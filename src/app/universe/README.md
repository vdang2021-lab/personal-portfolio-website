# The portfolio sky

Run `npm run dev -- --host 127.0.0.1 --port 5183` from this worktree. The portfolio is at [localhost](http://127.0.0.1:5183/) and the [GPU checks](http://127.0.0.1:5183/tests/geodesics.html) run on the same Vite server. The checks are outside the production entry point.

## From camera to image

- **Camera.** Home starts at spin 0.95, elevation 12° above the equator, roll 0.125 radians and radius 44 in units of GM/c². A locally nonrotating observer projects the pinhole rays into Boyer–Lindquist coordinates. Zoom changes the field of view. Model switching holds the camera fixed, so the shadow can move with spin.
- **Light paths.** `geodesic.glsl` derives the photon constants λ = Lz/E and η = Q/E². It evolves inverse radius and a three-component unit direction with fourth-order Runge–Kutta in rescaled Mino time. Differentiating the separated potentials avoids changing signs by hand at turning points. Integrating the radial part of the azimuth separately accounts for frame dragging without a singular longitude at the poles. Spin zero uses the same solver. See Gralla and Lupsasca on [Kerr null geodesics](https://arxiv.org/abs/1910.12881) and the [critical curve](https://arxiv.org/abs/1910.12873).
- **Visibility.** A ray ends at the outer horizon, at infinity or after 224 steps of 0.1. Cubic interpolation locates equatorial crossings. Two half-float RGBA textures hold the first two crossings within the emitting annulus, the sky direction and λ. Disabling the disk reveals that same sky. The maps are regenerated when the camera, viewport or spin changes. They stay resident during ordinary animation.
- **Sky motion.** The [Kerr and Schwarzschild geometries](https://arxiv.org/abs/1503.02172) are symmetric under rotation about the spin axis. At fixed radius and inclination, changing the observer's azimuth leaves the local lens map unchanged. For each escaping ray, `light.glsl` applies the inverse rotation around the polar axis expressed in camera coordinates, (0, cos e, −sin e), before sampling the shared star and dust atlas. Different parts of the lens map stretch the same moving source differently. Captured rays, the disk and framing retain their original behavior. The apparent rate of 0.075° per active second is an artistic choice. This models relative sky orientation only and omits orbital aberration, parallax and new frequency shifts from observer motion.
- **Emission.** The prograde disk starts at the innermost stable circular orbit, 1.93724 for Kerr and 6 for Schwarzschild, and fades out by radius 28. The angular rate follows Ω = 1/(r³ᐟ² + a). The circular-orbit frequency shift to infinity is g = √(1 − 3/r + 2a/r³ᐟ²) / [(1 + a/r³ᐟ²)(1 − Ωλ)]. The shader compresses bolometric g⁴ with exponent 0.19 to keep both sides readable. It omits the small additional frequency correction at the finite observer. [OSIRIS](https://link.springer.com/article/10.1140/epjc/s10052-022-10054-0) discusses relativistic disk images and numerical checks.
- **Appearance.** `sky.glsl` generates a seeded star and dust atlas. `light.glsl` advects layered noise through the disk coordinates, crossfading sheared patterns to limit aliasing. `finish.glsl` combines several filtered scales for bloom, grades the plasma amber and protects the text. The near-side highlight, relative image weights, sky brightness, time scale and slow optical zoom are artistic choices. The [DNGR paper](https://arxiv.org/abs/1502.03808) and [NASA overview](https://science.nasa.gov/universe/black-holes/anatomy/) informed the visual treatment.

The sky repeats, and the plasma is a thin procedural emitter. There is no magnetohydrodynamics, spectral transfer, photon travel-time delay or ray-bundle solver. Rays unresolved at the iteration limit contribute no sky. Subpixel rings and strongly magnified stars can shimmer. The numerical errors below apply to the integrator before half-float storage, rasterization and bloom.

## Validation

The browser test runs the production shader with extra diagnostics. It projects the analytic spherical photon orbits into the finite observer's frame independently in JavaScript, then bisects the capture boundary on the GPU. The finite-radius Schwarzschild prediction includes pinhole projection. Maximum absolute errors in screen impact coordinates, in GM/c², were as follows.

| Spin | Elevation | Observer radius | Samples | Maximum radial error |
| --- | --- | --- | --- | --- |
| 0 | 12° | 100,000 | 128 | 0.00000318 |
| 0 | 67° | 44 | 128 | 0.00000320 |
| 0.95 | 12° | 44 | 864 | 0.00000425 |
| 0.95 | 44° | 44 | 690 | 0.00000393 |
| 0.95 | 78° | 44 | 214 | 0.00000328 |

The distant Schwarzschild radius measured 5.1961493 against 3√3 ≈ 5.1961524. All 128 directions agreed within bisection resolution. The measured Kerr radial range narrowed from 2.652–6.953 at 12° to 4.428–5.364 at 78°. At 1.02 times the default critical curve, 830 of 864 rays yielded two disk crossings.

For 256 noncritical escaping rays, the RMS difference in outgoing unit direction relative to step 0.025 fell from 4.70 × 10⁻⁴ at step 0.4 to 3.04 × 10⁻⁵ at 0.2, 2.02 × 10⁻⁶ at 0.1 and 4.01 × 10⁻⁷ at 0.05. Maximum absolute residuals of the dimensionless radial and polar first integrals at step 0.1 were 1.18 × 10⁻⁶ and 1.15 × 10⁻⁶. These checks do not bound the error of every near-critical ray.

## Browser checks

On an Apple M5, macOS 26.5.2, Playwright Chromium 159 and WebKit 27.2 both passed the shader checks and desktop and mobile interaction tests. At 1440 × 900, matched 5.2-second Home samples before and after the sky change measured 60.0 → 59.8 fps in Chromium and 63.3 → 62.9 fps in WebKit. The 95th-percentile intervals were 17.5 → 17.1 ms and 19 → 19 ms respectively. These rates estimate submission cadence. Physical display presentation was unmeasured. At 1512 × 982 with device scale 2 the internal buffer was 2076 × 1349. Mobile emulation at 390 × 844 with scale 3 used 780 × 1688. No physical phone, shipping Safari app or lower-end GPU was measured.

A 30-second Chromium capture showed 2.25° of continuous apparent rotation. In the first five seconds, cross-correlation tracked a distant star patch about 10 pixels right and 3 up, a dust lane 8 right and 1 up, and a lensed inner patch 6 left and 4 up. These are local displacements in the final image, including the existing optical zoom. Rendering 252 frames across both models with the disk on and off recomputed the geodesic map only twice, once per model.

The renderer limits pixel density and total pixels, adjusts resolution from sustained frame intervals, stops on pause and while hidden, and starts paused for reduced motion. A static version of the existing dust sky is used when WebGL 2 or floating-point targets are unavailable. Chromium recovered from a forced context loss and passed a simulated visibility change.

Eight Chromium comparisons covered Home, Work, the Marcus Thomas gallery and Contact at 1440 × 900 and 390 × 844. Text, line boxes, computed fonts, element bounds, links and image sources matched the original checkout at `f1517e8c`. Tests also exercised all three disclosures, both models with and without the disk, range endpoints, paused adjustments, reset, Escape, keyboard focus, and preferences across sections.
