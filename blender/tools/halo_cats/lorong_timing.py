"""Frame-space trajectories for Bola di Lorong, independent of Blender."""


def smooth(x):
    x = min(1, max(0, x))
    return x*x*(3-2*x)


def track(f, *points):
    for (a, x), (b, y) in zip(points, points[1:]):
        if f <= b:
            return x + (y-x)*smooth((f-a)/(b-a))
    return points[-1][1]


def runner_path(pop):
    start, stop = (26, 152) if pop else (28, 162)
    start_x, end_x = (-.32, -12.21) if pop else (-1.93, -14.17)

    def x_at(t):
        # Three frames of acceleration, twelve of braking. Stagger the
        # children in profile but bring them together in the frontal shot.
        u = min(stop-start, max(0, t-start))
        d = stop-start
        s = u*u/6 if u < 3 else u-1.5-max(0, u-d+12)**2/24
        offset = 0 if pop else 1.25*(smooth((t-29)/33)-smooth((t-128)/28))
        lead = 0 if pop else .64*(1-smooth((t-50)/29))
        return start_x + (end_x-start_x)*s/(d-7.5) + offset - lead

    return start, stop, x_at
