//! One week. One test, one room, five days of light. A single continuous take.
pub mod cues;
mod page;
mod room;
mod score;
pub use score::score;
#[allow(dead_code)]
mod brand {
    include!(concat!(env!("OUT_DIR"), "/brand.rs"));
}
use brand::{MONO, WORDMARK};
use cues::*;
use fframes::{
    AudioMap, AudioTimestamp::*, AudioTrack, Duration, FFramesContext, Frame, Scene, Scenes, Shader,
    ShaderUniforms, Svgr, Video, include_media_dir, svgr, three_d,
};

include_media_dir!(pub struct Fonts, "../brand/fonts");
mod type_files {
    fframes::include_media_dir!(pub struct DisplayFonts, "media/fonts");
}
pub use type_files::DisplayFonts;
use room::{Room, SLAB_H, SLAB_X};

pub const WIDTH: usize = 1920;
pub const HEIGHT: usize = 1080;
const TEXT: &str = "Familjen Grotesk";
const INK: &str = "#111111";
const SOFT: &str = "#44474d";
const FAIL: &str = "#a81f13";
const PASS: &str = "#1a7048";

pub struct Film {
    parts: [Part; 7],
    room: Room,
    grain: Shader,
}
impl Default for Film {
    fn default() -> Self {
        Self {
            parts: [
                Part("Opening", MONDAY),
                Part("Monday", TUESDAY - MONDAY),
                Part("Tuesday", WEDNESDAY - TUESDAY),
                Part("Wednesday", THURSDAY - WEDNESDAY),
                Part("Thursday", FRIDAY - THURSDAY),
                Part("Friday", OUTRO - FRIDAY),
                Part("Card", END - OUTRO),
            ],
            room: Room::new(WIDTH as u32, HEIGHT as u32),
            // Fine grain keeps the soft wall free of colour bands.
            grain: Shader::sksl(include_str!("grain.sksl")),
        }
    }
}

/// Names a part of the timeline. The take itself has no cuts.
#[derive(Debug)]
struct Part(&'static str, f32);
impl Scene for Part {
    fn name(&self) -> &'static str {
        self.0
    }
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(self.1)
    }
    fn render_frame<'a>(&'a self, _: Frame, _: &FFramesContext<'a, '_>) -> Svgr<'a> {
        Svgr::empty()
    }
}

impl Video for Film {
    const FPS: usize = 60;
    const WIDTH: usize = WIDTH;
    const HEIGHT: usize = HEIGHT;
    fn duration(&self) -> Duration<'_> {
        Duration::Auto
    }
    fn audio(&self) -> AudioMap<'_> {
        AudioMap::from([AudioTrack::new("One week", Second(0.)..Eof)])
    }
    fn define_scenes(&self) -> Scenes<'_> {
        Scenes::from(self.parts.iter().map(|part| part as &dyn Scene).collect::<Vec<_>>())
    }
    fn render_frame<'a>(&'a self, frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = frame.global_index as f32 / Self::FPS as f32;
        let (image, camera) = self.room.image(t, ctx);
        let seed = (frame.global_index % 97) as f32 * 13.7;
        let grain = self.grain.draw(&frame, ShaderUniforms::new().float("seed", seed));
        svgr!(<svg xmlns="http://www.w3.org/2000/svg" width={WIDTH} height={HEIGHT}>
            <image href={image.href()} width="1920" height="1080"/>
            <image href={grain.href()} width="1920" height="1080"/>
            {titles(t)}
            {steps(t)}
            {closing(t, &camera)}
        </svg>)
    }
}

fn ease(t: f32, at: f32, len: f32) -> f32 {
    1.0 - (1.0 - ((t - at) / len).clamp(0.0, 1.0)).powi(3)
}
fn show(t: f32, at: f32, end: f32) -> f32 {
    ease(t, at, 0.45) * (1.0 - ease(t, end, 0.25))
}

/// A line that rises from behind its own baseline.
fn line<'a>(t: f32, at: f32, end: f32, x: f32, y: f32, size: f32, weight: u32, fill: &'static str, text: &'static str) -> Svgr<'a> {
    let rise = size * 0.32 * (1.0 - ease(t, at, 0.6));
    svgr!(<text x={x} y={y+rise} opacity={show(t,at,end)} font-family={TEXT} font-size={size} font-weight={weight} letter-spacing={-size*0.028} fill={fill}>{text}</text>)
}

fn titles<'a>(t: f32) -> Svgr<'a> {
    let pair = |at: f32, end: f32, says: [&'static str; 2]| {
        svgr!(<g>
            {line(t, at, end, 119., 240., 45., 400, SOFT, says[0])}
            {line(t, at + 0.08, end, 119., 294., 45., 400, SOFT, says[1])}
        </g>)
    };
    let day = |at: f32, end: f32, name: &'static str, says: [&'static str; 2]| {
        svgr!(<g>
            {line(t, at, end, 116., 172., 92., 600, INK, name)}
            {pair(at + 0.12, end, says)}
        </g>)
    };
    let (same, stop) = (TUESDAY_TAPS[3] + 0.1, IMPACT + 0.1);
    let error = show(t, DROP + 0.7, THURSDAY - 0.35);
    svgr!(<g>
        {line(t, 0.35, MONDAY - 1.05, 850., 505., 128., 600, INK, "Meet I.")}
        {line(t, 1.2, MONDAY - 1.05, 855., 588., 58., 400, SOFT, "The user in your tests.")}
        {day(MONDAY - 0.1, TUESDAY - 0.4, "Monday", ["You write", "one test."])}
        {line(t, TUESDAY, WEDNESDAY - 0.4, 116., 172., 92., 600, INK, "Tuesday")}
        {pair(TUESDAY + 0.12, same - 0.25, ["The page gets", "a redesign."])}
        {pair(same, WEDNESDAY - 0.4, ["Same names.", "Same test."])}
        {line(t, WEDNESDAY, THURSDAY - 0.4, 116., 172., 92., 600, INK, "Wednesday")}
        {pair(WEDNESDAY + 0.12, stop - 0.25, ["The button", "loses its name."])}
        {pair(stop, THURSDAY - 0.4, ["The test stops", "right there."])}
        {day(THURSDAY, FRIDAY - 0.4, "Thursday", ["You name it", "again."])}
        {day(FRIDAY, OUTRO - 0.3, "Friday", ["You ship it.", ""])}
        <g opacity={error} font-family={MONO} font-size="33" fill={FAIL}>
            <text x="119" y="944">"Unable to find an accessible element"</text>
            <text x="119" y="990">"with the role \"button\" and name \"Continue\""</text>
        </g>
    </g>)
}

/// Monday reads the test line by line. Later days only need its four verbs.
fn steps<'a>(t: f32) -> Svgr<'a> {
    let code = [
        "await I.see(heading('Sign in'))",
        "await I.fill(role('textbox', 'Email'), 'ada@example.com')",
        "await I.click(button('Continue'))",
        "await I.see(heading('Welcome, Ada').wait())",
    ];
    let lines = (0..4)
        .map(|i| {
            let start = if i == 0 { MONDAY + 0.35 } else { MONDAY_TAPS[i] - 0.42 };
            let end = if i == 3 { TUESDAY - 0.4 } else { MONDAY_TAPS[i + 1] - 0.54 };
            let on = ease(t, start, 0.14) * (1.0 - ease(t, end, 0.1));
            svgr!(<g opacity={on}>
                <text x="172" y="990" font-family={MONO} font-size="37" fill={INK}>{code[i]}</text>
                {tick(119., 977., ease(t, MONDAY_TAPS[i], 0.22))}
            </g>)
        })
        .collect::<Vec<_>>();
    let verbs = |on: f32, taps: [f32; 4], lost: f32| {
        let items = ["see", "fill", "click", "see"]
            .into_iter()
            .enumerate()
            .map(|(i, verb)| {
                let x = 119. + 208. * i as f32;
                let done = ease(t, taps[i], 0.2);
                let miss = if i == 2 { lost } else { 0.0 };
                let fill = if miss > 0.5 { FAIL } else { INK };
                svgr!(<g>
                    <text x={x+48.} y="990" font-family={MONO} font-size="37" fill={fill} opacity={0.5+0.5*done.max(miss)}>{verb}</text>
                    {tick(x, 977., done)}
                    <path d={format!("M{} 965l24 24m0 -24l-24 24",x)} fill="none" stroke={FAIL} stroke-width="5.5" opacity={miss}/>
                </g>)
            })
            .collect::<Vec<_>>();
        svgr!(<g opacity={on}>{items}</g>)
    };
    let [a, b] = WEDNESDAY_TAPS;
    svgr!(<g>
        {lines}
        {verbs(show(t, TUESDAY + 1.2, WEDNESDAY - 0.4), TUESDAY_TAPS, 0.)}
        {verbs(show(t, WEDNESDAY + 0.5, DROP + 0.55), [a, b, 99., 99.], ease(t, MISS + 0.05, 0.15))}
        {verbs(show(t, THURSDAY + 0.2, FRIDAY - 0.4), THURSDAY_TAPS, 0.)}
    </g>)
}

fn tick<'a>(x: f32, y: f32, on: f32) -> Svgr<'a> {
    svgr!(<path d={format!("M{x} {y}l10 11l21 -25")} fill="none" stroke={PASS} stroke-width="5.5"
        stroke-dasharray="50" stroke-dashoffset={50.*(1.-on)} opacity={if on > 0. { 1. } else { 0. }}/>)
}

/// The slab and ball in the room are the mark. The wordmark lines up with them.
fn closing<'a>(t: f32, camera: &three_d::Camera) -> Svgr<'a> {
    let at = |y: f32| {
        camera
            .project(three_d::vec3(SLAB_X, y, 0.0), WIDTH as f32, HEIGHT as f32)
            .unwrap_or_default()
    };
    let (top, base) = (at(SLAB_H), at(0.0));
    // In the logo file, the I is 180.4 units high and its centre is at x = 66.3.
    let k = (base.y - top.y) / 180.4;
    let (x, y) = (top.x + (235.0 - 66.3) * k, top.y + (40.0 - 23.0) * k);
    let on = ease(t, OUTRO + 0.75, 0.6);
    let left = top.x - 17.0 * k;
    svgr!(<g>
        <path d={WORDMARK} fill={INK} opacity={on} transform={format!("translate({} {y}) scale({k})",x+34.*(1.-on))}/>
        {line(t, OUTRO + 1.15, END + 1., left, 800., 58., 400, INK, "UI tests that act like your user.")}
        <text x={left} y="880" font-family={MONO} font-size="38" fill={SOFT} opacity={ease(t,OUTRO+1.45,0.5)}>"npm install --save-dev kahraman"</text>
    </g>)
}
