//! The page under test, drawn as SVG and used as a texture. One pixel is one millimetre.
use crate::{MONO, cues::*};
use fframes::{Svgr, svgr};

pub const W: u32 = 1700;
pub const H: u32 = 1130;
const TEXT: &str = "Familjen Grotesk";
const OLD: &str = "Space Grotesk";
const COBALT: &str = "#2438f5";

/// Where the ball touches the heading, the email field, the button and the welcome heading.
pub const MONDAY_SPOTS: [[f32; 2]; 4] = [[560., 245.], [1370., 575.], [545., 808.], [980., 505.]];
pub const NEW_SPOTS: [[f32; 2]; 4] = [[780., 325.], [985., 755.], [1505., 755.], [1290., 500.]];
pub const LOST_SPOT: [f32; 2] = [1485., 755.];

fn ramp(t: f32, at: f32, len: f32) -> f32 {
    let x = ((t - at) / len).clamp(0.0, 1.0);
    x * x * (3.0 - 2.0 * x)
}
/// Visible from `at` until `end`.
fn span(t: f32, at: f32, end: f32) -> f32 {
    ramp(t, at, 0.1) * (1.0 - ramp(t, end - 0.12, 0.12))
}
fn typed(t: f32, at: f32, pace: f32) -> &'static str {
    let mail = "ada@example.com";
    let n = ((t - at) / pace).clamp(0.0, mail.len() as f32) as usize;
    &mail[..n]
}

/// The outline and label of a found control: its role and its name.
fn found<'a>(rect: [f32; 4], label: &'static str, below: bool, right: bool, colour: &'static str, on: f32) -> Svgr<'a> {
    let [x, y, w, h] = rect;
    let lw = label.chars().count() as f32 * 26.4 + 44.0;
    let lx = if right { x + w + 14.0 - lw } else { x - 14.0 };
    let ly = if below { y + h + 30.0 } else { y - 106.0 };
    let fill = if colour == "#ff8f82" { "#b8281b" } else { COBALT };
    svgr!(<g opacity={on}>
        <rect x={x-14.} y={y-14.} width={w+28.} height={h+28.} rx="24" fill="none" stroke={colour} stroke-width="7"/>
        <rect x={lx} y={ly} width={lw} height="76" rx="9" fill={fill}/>
        <text x={lx+22.} y={ly+53.} font-family={MONO} font-size="44" fill="#ffffff">{label}</text>
    </g>)
}

pub fn monday<'a>(t: f32) -> Svgr<'a> {
    let [see, fill, click, welcome] = MONDAY_TAPS;
    let sent = ramp(t, click + 0.16, 0.24);
    let press = span(t, click, click + 0.3);
    svgr!(<svg xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox="0 0 1700 1130">
        <rect width="1700" height="1130" fill="#fbfbfa"/>
        <g opacity={1.0-sent} font-family={OLD} fill="#17181b">
            <text x="130" y="275" font-size="108" font-weight="700">"Sign in"</text>
            <text x="130" y="365" font-size="52" fill="#5d6168">"Use your work email."</text>
            <text x="130" y="475" font-size="46">"Email"</text>
            <rect x="130" y="505" width="1440" height="140" rx="6" fill="#ffffff" stroke="#8d929a" stroke-width="4"/>
            <text x="172" y="594" font-size="56">{typed(t, fill + 0.1, 0.045)}</text>
            <rect x="130" y="738" width="480" height="140" rx="6" fill={if press > 0.5 { "#c4c8cd" } else { "#dfe1e4" }} stroke="#8d929a" stroke-width="4"/>
            <text x="370" y="826" font-size="54" text-anchor="middle">"Continue"</text>
            {found([130.,190.,390.,100.],"heading “Sign in”",false,false,COBALT,span(t,see,fill))}
            {found([130.,505.,1440.,140.],"textbox “Email”",true,true,COBALT,span(t,fill,click))}
            {found([130.,738.,480.,140.],"button “Continue”",true,false,COBALT,span(t,click,click+0.4))}
        </g>
        <g opacity={sent} font-family={OLD} fill="#17181b">
            <text x="130" y="545" font-size="118" font-weight="700">"Welcome, Ada"</text>
            <text x="130" y="745" font-size="54" fill="#5d6168">"You’re signed in."</text>
            {found([130.,450.,800.,112.],"heading “Welcome, Ada”",false,false,COBALT,span(t,welcome,TUESDAY+2.))}
        </g>
    </svg>)
}

/// The redesign. It serves Tuesday to Friday.
pub fn redesign<'a>(t: f32) -> Svgr<'a> {
    let soft = "#8f9bff";
    let (taps, day_end) = if t < WEDNESDAY - 0.7 {
        (TUESDAY_TAPS, WEDNESDAY - 0.7)
    } else if t < THURSDAY - 0.3 {
        ([WEDNESDAY_TAPS[0], WEDNESDAY_TAPS[1], 99., 99.], THURSDAY)
    } else {
        (THURSDAY_TAPS, 99.)
    };
    let [see, fill, click, welcome] = taps;
    // The form comes back overnight, before Wednesday.
    let sent = if t < WEDNESDAY - 0.7 {
        ramp(t, TUESDAY_TAPS[2] + 0.1, 0.2)
    } else if t < THURSDAY - 0.3 {
        1.0 - ramp(t, WEDNESDAY - 0.7, 0.35)
    } else {
        ramp(t, THURSDAY_TAPS[2] + 0.1, 0.2)
    };
    let shrink = ramp(t, WEDNESDAY + 0.12, 0.5);
    let fall = ((t - WEDNESDAY) / 0.62).clamp(0.0, 1.0);
    let width = 400.0 - 230.0 * shrink;
    let left = 1570.0 - width;
    let lost = span(t, MISS + 0.05, THURSDAY);
    let name = ramp(t, NAMED - 0.22, 0.22);
    let named = name * (1.0 - ramp(t, THURSDAY_TAPS[1] - 0.15, 0.1));
    let press = span(t, click, click + 0.25);
    // The taps are half a second apart, so the address must be complete before the next one.
    let mail = typed(t, fill, 0.027);
    let word = format!("translate(1370 {}) rotate({})", 776. + 520. * fall * fall, -24. * fall);
    let gone = if fall < 1.0 { 1.0 } else { 0.0 };
    svgr!(<svg xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox="0 0 1700 1130">
        <rect width="1700" height="1130" fill="#1d1f24"/>
        <g opacity={1.0-sent} font-family={TEXT} fill="#f4f5f6">
            <text x="130" y="380" font-size="188" font-weight="600" letter-spacing="-7">"Sign in"</text>
            <text x="130" y="488" font-size="66" fill="#b4b7bd">"Use your work email."</text>
            <text x="130" y="636" font-size="50" fill="#b4b7bd">"Email"</text>
            <rect x="130" y="670" width={left-170.} height="170" rx="30" fill="#2b2e35" stroke="#555963" stroke-width="4"/>
            <text x="180" y="776" font-size="62">{mail}</text>
            // The falling word is light on the page and dark on the button.
            <defs><clipPath id="button"><rect x={left} y="670" width={width} height="170" rx="30"/></clipPath></defs>
            <text transform={word.clone()} font-size="66" font-weight="600" text-anchor="middle" fill="#f4f5f6" opacity={gone}>"Continue"</text>
            <rect x={left} y="670" width={width} height="170" rx="30" fill={if press > 0.5 { "#c9ccd2" } else { "#f4f5f6" }}/>
            <g clip-path="url(#button)">
                <text transform={word} font-size="66" font-weight="600" text-anchor="middle" fill="#17181c" opacity={gone}>"Continue"</text>
            </g>
            <path d="M1447 755H1522M1492 723L1524 755L1492 787" fill="none" stroke="#17181c" stroke-width="11" opacity={ramp(t,WEDNESDAY+0.4,0.2)}/>
            {found([130.,245.,560.,150.],"heading “Sign in”",false,false,soft,span(t,see,fill))}
            {found([130.,670.,left-170.,170.],"textbox “Email”",true,false,soft,span(t,fill,if click > 90. { MISS } else { click }))}
            {found([left,670.,width,170.],"button “Continue”",true,true,soft,span(t,click,click+0.35))}
            {found([left,670.,width,170.],"button, no name",true,true,"#ff8f82",lost)}
            <g transform={format!("translate(0 {})",-120.*(1.-name))}>
                {found([left,670.,width,170.],"aria-label=\"Continue\"",true,true,soft,named)}
            </g>
        </g>
        <g opacity={sent} font-family={TEXT} fill="#f4f5f6">
            <text x="130" y="560" font-size="180" font-weight="600" letter-spacing="-7">"Welcome, Ada"</text>
            <text x="130" y="760" font-size="66" fill="#b4b7bd">"You’re signed in."</text>
            {found([130.,415.,1052.,180.],"heading “Welcome, Ada”",false,false,soft,span(t,welcome,day_end.min(FRIDAY)))}
        </g>
    </svg>)
}
