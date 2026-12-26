"""Judging the independent check: the site's answers against the GPlates Web Service's.

This is kept apart from check.py, which needs pyGPlates and the model's files, so that the judging
itself can be tested on any machine (pipeline/test_service.py, which GitHub runs).
"""


def placed(answer):
    """Whether the service placed a point. Where it has no ground for the point at that age it
    answers null, or a position that is not on the globe."""
    return bool(answer) and answer[0] is not None and answer[1] is not None and abs(answer[0]) <= 360 and abs(answer[1]) <= 90


def judge(positions, answers, limit_km, km_apart):
    """Compare the two, pair by pair.

    positions  the site's answers: [{'name': ..., 'at': {'50': [lon, lat] or None, ...}}, ...]
    answers    the service's: {50: [[lon, lat] or None, one for each place in the same order], ...}
    km_apart   km_apart(lon, lat, lon, lat)

    A pair counts toward the worst distance where both place the point. Where the service places it
    and the site has no ground for it, that is a miss by itself: without this a build that lost a
    city's ground would be compared on fewer pairs and pass. Where the service does not place it the
    pair is set aside, since older ground than the model has is nothing the service can speak to;
    whether the site agrees there is recorded but not judged.
    """
    rows, worst = [], 0.0
    for age, coords in answers.items():
        if len(coords) != len(positions):
            raise ValueError(f'the service answered for {len(coords)} places at {age} Ma, and {len(positions)} were asked')
        for place, theirs in zip(positions, coords):
            ours = place['at'][str(age)]
            row = {'place': place['name'], 'age': age}
            if not placed(theirs):
                row.update({'service': 'does not place it at this age', 'site_agrees': ours is None})
            elif ours is None:
                row['site'] = 'has no ground for it at this age'
            else:
                km = km_apart(ours[0], ours[1], theirs[0], theirs[1])
                worst = max(worst, km)
                row['km_apart'] = round(km, 2)
            rows.append(row)
    compared = sum('km_apart' in r for r in rows)
    lost = sum('site' in r for r in rows)
    return {'limit_km': limit_km, 'asked': len(rows), 'compared': compared, 'worst_km': round(worst, 2),
            'site_has_no_ground': lost, 'only_the_site_places': sum(r.get('site_agrees') is False for r in rows),
            'passed': compared > 0 and worst <= limit_km and lost == 0, 'rows': rows}
