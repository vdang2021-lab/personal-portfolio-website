// Prograde equatorial ISCO in M for the two supported spins.
float innerRadius(float spin) { return spin == 0.0 ? 6.0 : 1.93723788; }
const float observerRadius = 44.0;
const float stepSize = 0.10;
