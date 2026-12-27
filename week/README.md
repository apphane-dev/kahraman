# One Week

This 32-second film follows one kahraman browser test through five days in a
grey studio. The test passes after a redesign. On Wednesday the Continue
button loses its accessible name. The music stops as the ball hits the floor.
On Thursday the name returns and the ball completes the four-note phrase.

The studio and story come from the site at `6b0bc07`. The film uses the
[brand assets](../brand/) and two weights of [Familjen Grotesk](media/FamiljenGrotesk-LICENSE.txt).

## Render on macOS

Use a Mac with Metal, the Xcode command line tools and Rust with edition 2024
support. The project pins fframes 1.5.0. Run these commands from this directory.

```sh
brew install pkg-config ffmpeg x264 x265 opus nasm ninja
cargo run --release --locked -p kahraman-week -- preview 0s
cargo run --release --locked -p kahraman-week -- render -o kahraman-one-week.mp4
```

The local MP4 contains 1920 × 1080 H.264 video at 60 fps and stereo AAC audio.
Git ignores the render and review images.

## Edit and review

- [lib.rs](src/lib.rs) directs the continuous take. [room.rs](src/room.rs)
  builds the 3D set and [page.rs](src/page.rs) draws the form.
- [cues.rs](src/cues.rs) sets the timing for the picture and sound.
  [score.rs](src/score.rs) synthesizes the music, taps, typing and room tone.

```sh
cargo run --release --locked -p kahraman-week -- strip -n 24
cargo run --release --locked -p kahraman-week -- inspect --all-frames --pops
cargo run --release --locked -p kahraman-week -- audio analyze
```
