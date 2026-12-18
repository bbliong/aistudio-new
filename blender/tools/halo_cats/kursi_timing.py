"""25 fps acting curves, adapted from the DeepSeek reaction draft."""


def chair_x(f):
    # Move between independent sets only on the hard cut.
    return 0 if f < 82 else 20.77 + .122 * max(0, f - 133)


def reaction(f):
    def ss(a, b):
        t = max(0., min(1., (f-a)/(b-a)))
        return t**3 * (t*(6*t-15)+10)

    def sound(peak):
        return ss(peak-4, peak)*(1-ss(peak, peak+4))

    vowels = sound(34)+sound(43)
    jaw = .32*ss(15,21)*(1-ss(49,61)) + .20*vowels
    blink = ss(55.5,58)*(1-ss(58,60.5))
    recoil = ss(15,20)*(1-ss(25,34))
    nod = -7*recoil + 2.5*vowels + 11*ss(62,74) - 6*ss(98,112)
    gaze = -56*(1-ss(60,70))
    return jaw, blink, nod, gaze, ss(61,69)

