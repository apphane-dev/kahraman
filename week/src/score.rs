//! One week. A four-note phrase played by the controls, at 120 BPM.
use crate::cues::*;
use fframes::{AudioData, media::PreloadedAudioData};
use std::f32::consts::TAU;

const RATE: usize = 48_000;
const BEAT: f32 = 0.5;
const NOTES: [i32; 4] = [66, 69, 76, 74]; // F# A E D

fn angular(note: i32) -> f32 {
    TAU * 440.0 * 2f32.powf((note - 69) as f32 / 12.)
}

struct Mix {
    frames: Vec<[f32; 2]>,
    seed: u32,
}

impl Mix {
    // All sounds start on the same clock as the picture. The noise source is
    // seeded once so preview, analysis and export have identical transients.
    fn play(&mut self, at: f32, len: f32, pan: f32, mut sample: impl FnMut(f32, f32) -> f32) {
        let start = (at * RATE as f32).round() as usize;
        let count = (len * RATE as f32).round() as usize;
        for (i, frame) in self.frames[start..].iter_mut().take(count).enumerate() {
            let t = i as f32 / RATE as f32;
            self.seed = self.seed.wrapping_mul(1664525).wrapping_add(1013904223);
            let noise = self.seed as i32 as f32 / i32::MAX as f32;
            let v = sample(t, noise) * (t * 1800.).min(1.) * ((len - t) * 90.).min(1.);
            frame[0] += v * (1. - pan);
            frame[1] += v * (1. + pan);
        }
    }

    // A soft hammer excites two slightly detuned strings. The upper partials
    // decay first, leaving the low note behind the moving page.
    fn felt(&mut self, at: f32, note: i32, gain: f32, length: f32) {
        let w = angular(note);
        let pan = (note as f32 - 56.) * 0.009;
        self.play(at, length, pan, |t, _| {
            let p = w * t;
            let ring = 0.58 * p.sin()
                + 0.42 * (p * 1.0019).sin()
                + 0.34 * (2.001 * p).sin() * (-1.6 * t).exp()
                + 0.16 * (3.006 * p).sin() * (-3.2 * t).exp();
            let envelope =
                (1. - (-84. * t).exp()) * (-1.9 * t / length).exp() * ((length - t) * 2.6).min(1.);
            gain * envelope * ring
        });
    }

    fn chord(&mut self, at: f32, notes: [i32; 4], duration: f32, gain: f32) {
        for (i, note) in notes.into_iter().enumerate() {
            let offset = i as f32 * 0.024;
            self.felt(
                at + offset,
                note,
                gain * [0.21, 0.12, 0.105, 0.087][i],
                duration - offset,
            );
        }
    }

    // Short, dry wooden attack followed by the glass resonance of the page.
    fn touch(&mut self, at: f32, index: usize, pan: f32) {
        let w = angular(NOTES[index]);
        self.play(at, 1.24, pan, |t, n| {
            let p = w * t;
            let attack = (0.19 * n + 0.29 * (p * 0.51).sin()) * (-143. * t).exp();
            let ring = 0.185 * p.sin() * (-3.9 * t).exp()
                + 0.056 * (p * 2.716).sin() * (-12. * t).exp()
                + 0.042 * (p * 4.05).sin() * (-23. * t).exp();
            attack + ring * (t * 260.).min(1.)
        });
    }

    fn phrase(&mut self, taps: &[f32], pans: [f32; 4]) {
        for (i, &at) in taps.iter().enumerate() {
            self.touch(at, i, pans[i]);
        }
    }

    // Follow the diminishing arcs in room::settle. The final contact is
    // almost inaudible, especially on the three returns to the mark.
    fn land(&mut self, at: f32, gain: f32, pan: f32) {
        for (delay, level) in [(0., 1.), (0.36, 0.50), (0.576, 0.24), (0.7056, 0.09)] {
            self.play(at + delay, 0.21, pan, |t, n| {
                let p = TAU * t;
                gain * level
                    * ((p * 144.).sin() * (-33. * t).exp()
                        + 0.54 * (p * 493.).sin() * (-62. * t).exp()
                        + 0.21 * (p * 1187.).sin() * (-89. * t).exp()
                        + 0.23 * n * (-195. * t).exp())
            });
        }
    }

    fn movement(&mut self, at: f32, len: f32, pan: f32) {
        let mut air = 0.;
        self.play(at, len, pan, |t, n| {
            air += 0.049 * (n - air);
            0.163 * air * (0.5 - 0.5 * (TAU * t / len).cos()).powi(2)
        });
    }

    fn finish(mut self) -> AudioData<'static> {
        // Damp the entire ensemble at the missing tap. The floor contacts
        // start later and keep their small room reflections.
        for (i, frame) in self.frames.iter_mut().enumerate() {
            let t = i as f32 / RATE as f32;
            if t < IMPACT {
                let release = ((MISS - t) / 0.094).clamp(0., 1.);
                frame[0] *= release;
                frame[1] *= release;
            }
        }
        let mut tone = [0.; 2];
        let mut left = Vec::with_capacity(self.frames.len());
        let mut right = Vec::with_capacity(self.frames.len());
        for i in 0..self.frames.len() {
            let t = i as f32 / RATE as f32;
            for lag in [1237, 2029, 3137, 4877] {
                if i >= lag {
                    self.frames[i][0] += 0.128 * self.frames[i - lag][1];
                    self.frames[i][1] += 0.128 * self.frames[i - lag + 97][0];
                }
            }
            let fade = ((END - t) / 1.13).min(1.).powi(2) * (t * 12.).min(1.);
            for (ch, track) in [&mut left, &mut right].into_iter().enumerate() {
                self.seed = self.seed.wrapping_mul(1664525).wrapping_add(1013904223);
                let noise = self.seed as i32 as f32 / i32::MAX as f32;
                tone[ch] += 0.035 * (noise - tone[ch]);
                let dry = self.frames[i][ch] + 0.006 * tone[ch];
                track.push(0.78 * (1.9 * dry).tanh() * fade);
            }
        }
        AudioData::Preloaded(PreloadedAudioData {
            samples: left.into(),
            right: Some(right.into()),
            sample_rate: RATE as u32,
        })
    }
}

pub fn score() -> AudioData<'static> {
    let mut mix = Mix {
        frames: vec![[0.; 2]; RATE * END as usize],
        seed: 4271,
    };
    mix.felt(0., 50, 0.174, 3.8);
    mix.felt(0.09, 69, 0.08, 3.4);
    mix.land(SETTLE, 0.305, -0.23);
    mix.felt(2., 61, 0.093, 2.4);
    mix.felt(2. + BEAT, 64, 0.096, 2.5);
    mix.movement(MONDAY - 1.25, 1.6, 0.29);

    mix.chord(MONDAY, [38, 57, 61, 64], 4.6, 1.);
    mix.felt(MONDAY + 5. * BEAT, 45, 0.149, 3.25);
    mix.phrase(&MONDAY_TAPS, [-0.06, 0.36, -0.05, 0.18]);
    for i in 1..=15 {
        let f = TAU * (648. + (i * 137 % 423) as f32);
        mix.play(
            MONDAY_TAPS[1] + 0.1 + 0.045 * i as f32,
            0.045,
            0.19,
            |t, n| 0.045 * (n + (t * f).sin()) * (-105. * t).exp(),
        );
    }

    mix.movement(TUESDAY, 1.4, 0.12);
    mix.chord(TUESDAY, [35, 54, 57, 62], 4.25, 1.);
    mix.felt(TUESDAY + 3. * BEAT, 61, 0.1, 2.25);
    let controls = [0.06, 0.17, 0.37, 0.26];
    mix.phrase(&TUESDAY_TAPS, controls);
    mix.chord(TUESDAY + 4., [43, 54, 59, 62], 2.65, 0.82);

    mix.movement(WEDNESDAY, 0.62, 0.3);
    mix.chord(WEDNESDAY, [40, 55, 59, 62], 2.25, 0.84);
    mix.phrase(&WEDNESDAY_TAPS, controls);
    mix.land(IMPACT, 0.245, 0.35);

    mix.chord(THURSDAY, [43, 54, 59, 62], 3.7, 0.94);
    mix.play(NAMED, 0.16, 0.32, |t, n| {
        0.119 * (n + (TAU * 979. * t).sin()) * (-78. * t).exp()
    });
    mix.phrase(&THURSDAY_TAPS, controls);
    for taps in [MONDAY_TAPS, TUESDAY_TAPS, THURSDAY_TAPS] {
        mix.land(taps[3] + 0.8, 0.137, -0.31);
    }

    mix.chord(FRIDAY, [45, 52, 59, 62], 2.2, 0.86);
    mix.felt(FRIDAY + 2. * BEAT, 61, 0.12, 1.28);
    mix.movement(OUTRO - 0.7, 1.5, 0.28);
    mix.chord(OUTRO, [38, 57, 62, 66], 3.85, 1.);
    mix.felt(OUTRO + 1.0, 69, 0.117, 2.85);
    mix.felt(OUTRO + 1.5, 74, 0.097, 2.4);
    mix.finish()
}
