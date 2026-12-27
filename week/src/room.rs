//! The room: a real studio with one sun. The I. mark is a slab and a ball.
//! The page under test is a standing board. Its interface is a live SVG texture.
use crate::{cues::*, page};
use fframes::{FFramesContext, media::ImageData, three_d::*};
use std::f32::consts::PI;

/// Metres for one unit of the brand geometry. The slab and ball keep the mark's proportions.
const UNIT: f32 = 0.588 / 784.3;
pub const SLAB_H: f32 = 784.3 * UNIT;
const SLAB_W: f32 = 147.9 * UNIT;
const BALL: f32 = 106.4 * UNIT;
pub const SLAB_X: f32 = -0.55;
const HOME: Vec3 = Vec3::new(SLAB_X + (627.2 - 340.3) * UNIT, BALL, 0.0);
const PAGE_X: f32 = 1.05;
const PAGE_W: f32 = page::W as f32 / 1000.0;
const PAGE_H: f32 = page::H as f32 / 1000.0;
const DEPTH: f32 = 0.05;
const FACE: f32 = DEPTH * 0.5 + 0.002;

pub struct Room {
    scene: Scene,
    ball: NodeId,
    board: NodeId,
    front: NodeId,
    back: NodeId,
    sun: NodeId,
    sky: NodeId,
    renderer: Renderer,
}

fn smooth(t: f32, at: f32, len: f32) -> f32 {
    let x = ((t - at) / len).clamp(0.0, 1.0);
    x * x * x * (x * (x * 6.0 - 15.0) + 10.0)
}

/// Follow keyframes of (time the move starts, length, value).
fn follow<const N: usize>(t: f32, start: [f32; N], moves: &[(f32, f32, [f32; N])]) -> [f32; N] {
    moves.iter().fold(start, |from, (at, len, to)| {
        let u = smooth(t, *at, *len);
        std::array::from_fn(|i| from[i] + (to[i] - from[i]) * u)
    })
}

/// The floor curves up into the wall, so the room has no hard corner.
fn cyclorama() -> Geometry {
    let radius = 0.9;
    let mut profile = vec![vec2(6.0, 0.0), vec2(-0.9, 0.0)];
    for i in 1..=24 {
        let a = i as f32 / 24.0 * PI * 0.5;
        profile.push(vec2(-0.9 - radius * a.sin(), radius * (1.0 - a.cos())));
    }
    profile.push(vec2(-0.9 - radius, 7.0));
    let (l, r) = (-9.0, 9.0);
    let mut points = Vec::new();
    for pair in profile.windows(2) {
        let (a, b) = (pair[0], pair[1]);
        let quad = [vec3(l, a.y, a.x), vec3(r, a.y, a.x), vec3(r, b.y, b.x), vec3(l, b.y, b.x)];
        points.extend([quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]]);
    }
    Geometry::from_triangles(&points).smooth(40.0)
}

impl Room {
    pub fn new(width: u32, height: u32) -> Self {
        let mut scene = Scene::new()
            .environment(Environment::studio().intensity(0.12))
            .background(Background::Color(Rgb::hex(0xe3e5e7)));
        scene.add(
            Node::mesh(cyclorama(), Material::standard(0xdfe2e5).roughness(0.92)).shadows(false, true),
        );
        scene.add(
            Node::mesh(
                Geometry::rounded_box(SLAB_W, SLAB_H, SLAB_W, 0.004, 3),
                Material::standard(0x17181b).roughness(0.42),
            )
            .at(SLAB_X, SLAB_H * 0.5, 0.0),
        );
        let ball = scene.add(Node::mesh(
            Geometry::sphere(BALL, 64, 48),
            Material::standard(0x2438f5).roughness(0.38),
        ));
        let board = scene.add(Node::group().at(PAGE_X, PAGE_H * 0.5, 0.0));
        scene.add_to(
            board,
            Node::mesh(
                Geometry::rounded_box(PAGE_W, PAGE_H, DEPTH, 0.006, 3),
                Material::standard(0xc9cdd1).roughness(0.6),
            ),
        );
        let face = |x: f32| {
            Node::mesh(
                Geometry::plane(PAGE_W - 0.004, PAGE_H - 0.004),
                Material::standard(0xffffff).roughness(0.55),
            )
            .shadows(false, true)
            .at(0.0, 0.0, x)
        };
        let front = scene.add_to(board, face(FACE));
        let back = scene.add_to(board, face(-FACE).rotate_y(PI));
        let sun = scene.add(Node::light(Light::sun(Rgb::WHITE, 1.0, Vec3::Y)));
        let sky = scene.add(Node::light(Light::hemisphere(0xf4f7ff, 0xd9d6d2, 1.0)));
        Self {
            scene,
            ball,
            board,
            front,
            back,
            sun,
            sky,
            renderer: Renderer::new(width, height).tone_mapping(ToneMapping::Linear),
        }
    }

    pub fn image(&self, t: f32, ctx: &FFramesContext) -> (ImageData<'static>, Camera) {
        let mut scene = self.scene.clone();
        scene[self.ball].position = ball(t);
        // The board slides in for Monday, turns on Tuesday and leaves for the closing card.
        let [away] = follow(t, [6.0], &[(MONDAY - 1.25, 1.6, [0.0]), (OUTRO - 0.7, 1.5, [9.0])]);
        scene[self.board].position.x = PAGE_X + away;
        scene[self.board].visible = away < 5.5;
        scene[self.board].rotation = euler(0.0, PI * smooth(t, TUESDAY, 1.4), 0.0);
        for (id, svg, on) in [
            (self.front, page::monday(t), t < TUESDAY + 1.4),
            (self.back, page::redesign(t), t > TUESDAY),
        ] {
            if let (true, Some(image)) = (on, ctx.render_svgr(svg, page::W, page::H))
                && let Some(material) = scene[id].material_mut()
            {
                material.map = Some(Texture::from_image(&image).into());
            }
        }

        // One sun for the whole week. A cloud passes when the test fails.
        let [azimuth, elevation] = follow(
            t,
            [-68.0, 24.0],
            &[
                (MONDAY - 0.8, 1.6, [-50.0, 34.0]),
                (TUESDAY - 0.3, 1.9, [-24.0, 47.0]),
                (WEDNESDAY - 0.6, 1.8, [6.0, 54.0]),
                (THURSDAY - 0.6, 1.6, [34.0, 42.0]),
                (FRIDAY - 0.8, 2.4, [58.0, 17.0]),
            ],
        );
        let (az, el) = (deg(azimuth), deg(elevation));
        let from = vec3(az.sin() * el.cos(), el.sin(), az.cos() * el.cos());
        let cloud = smooth(t, MISS, 0.5) - smooth(t, THURSDAY - 0.5, 0.9);
        let evening = smooth(t, FRIDAY - 0.6, 2.0);
        let warm = Rgb::WHITE.lerp(Rgb::hex(0xffd3a4), 0.42 * evening);
        let shadow = Shadow {
            map_size: 4096,
            softness: 5.0,
            strength: 0.86,
            // A fixed box, so shadow edges do not jump when objects move.
            bounds: Some(Aabb::from_points([vec3(-1.6, 0.0, -1.9), vec3(2.4, 1.5, 0.8)])),
            ..Default::default()
        };
        if let Object::Light(light) = &mut scene[self.sun].object {
            *light = Light::directional(warm, (2.55 + 2.3 * evening) * (1.0 - 0.62 * cloud), from).with_shadow(shadow);
        }
        if let Some(light) = scene[self.sky].light_mut() {
            *light.intensity_mut() = 1.78 - 0.5 * cloud - 0.12 * evening;
        }
        let camera = camera(t);
        (self.renderer.render(&scene, &camera), camera)
    }
}

pub fn camera(t: f32) -> Camera {
    let near = [-0.02, 0.46, 3.0, 0.02, 0.31, 0.0];
    let days = [0.55, 0.66, 3.62, 0.66, 0.47, 0.0];
    let close = [0.62, 0.6, 3.42, 0.735, 0.44, 0.0];
    let card = [1.13, 0.52, 5.5, 1.13, 0.17, 0.0];
    let k = follow(
        t,
        near,
        &[
            (MONDAY - 1.0, 1.9, days),
            (WEDNESDAY + 1.6, 1.5, close),
            (THURSDAY - 0.4, 1.4, days),
            (FRIDAY - 0.4, 1.9, [0.1, 0.86, 5.0, 0.42, 0.46, 0.0]),
            (OUTRO - 0.5, 1.6, card),
        ],
    );
    // A slow drift keeps the holds alive.
    let drift = 0.035 * (t * 0.36).sin() * (1.0 - smooth(t, OUTRO, 1.0));
    Camera::perspective(28.0)
        .position(vec3(k[0] + drift, k[1], k[2]))
        .look_at(vec3(k[3], k[4], k[5]))
}

/// A point on the page in texture pixels, with the ball touching the glass.
fn on_page([x, y]: [f32; 2]) -> Vec3 {
    vec3(
        PAGE_X - PAGE_W * 0.5 + x / 1000.0,
        PAGE_H - y / 1000.0,
        FACE + BALL,
    )
}

/// One ballistic hop. `out` bulges towards the camera, `up` is the height of the arc.
fn hop(t: f32, (t0, a): (f32, Vec3), (t1, b): (f32, Vec3), out: f32, up: f32) -> Vec3 {
    let u = ((t - t0) / (t1 - t0)).clamp(0.0, 1.0);
    let arc = 4.0 * u * (1.0 - u);
    a.lerp(b, u) + vec3(0.0, up * arc, out * arc)
}

/// Small bounces in place after landing at `at`.
fn settle(t: f32, at: f32, rest: Vec3, height: f32) -> Vec3 {
    let (mut start, mut len, mut h) = (at, 0.36, height);
    for _ in 0..3 {
        if t < start + len {
            let u = ((t - start) / len).max(0.0);
            return rest + Vec3::Y * (h * 4.0 * u * (1.0 - u));
        }
        start += len;
        len *= 0.6;
        h *= 0.3;
    }
    rest
}

fn visit(t: f32, taps: [f32; 4], spots: [[f32; 2]; 4], from: Vec3, leave: f32) -> Vec3 {
    let at: [(f32, Vec3); 4] = std::array::from_fn(|i| (taps[i], on_page(spots[i])));
    let gap = taps[1] - taps[0];
    if t < taps[0] {
        return hop(t, (taps[0] - leave, from), at[0], 0.3, 0.26);
    }
    for i in 0..3 {
        if t < taps[i + 1] {
            return hop(t, at[i], at[i + 1], 0.12 + 0.26 * gap, 0.02 + 0.09 * gap);
        }
    }
    let land = taps[3] + 0.8;
    if t < land {
        return hop(t, at[3], (land, HOME), 0.3, 0.1);
    }
    settle(t, land, HOME, 0.045)
}

pub fn ball(t: f32) -> Vec3 {
    if t < SETTLE {
        // Fall into place beside the slab. The first frames already show it in the air.
        let u = (t / SETTLE).min(1.0);
        return HOME + vec3(0.3 * (1.0 - u), 0.82 * (1.0 - u * u), 0.0);
    }
    if t < MONDAY {
        return settle(t, SETTLE, HOME, 0.09);
    }
    if t < TUESDAY {
        return visit(t, MONDAY_TAPS, page::MONDAY_SPOTS, HOME, 0.8);
    }
    if t < WEDNESDAY {
        return visit(t, TUESDAY_TAPS, page::NEW_SPOTS, HOME, 0.7);
    }
    let floor = vec3(1.62, BALL, 0.34);
    if t < THURSDAY + 0.6 {
        return wednesday(t, floor);
    }
    visit(t, THURSDAY_TAPS, page::NEW_SPOTS, floor, 0.4)
}

fn wednesday(t: f32, floor: Vec3) -> Vec3 {
    let [first, second] = WEDNESDAY_TAPS;
    let spots = page::NEW_SPOTS.map(on_page);
    // It stops just before the button. There is nothing to press.
    let short = on_page(page::LOST_SPOT) + Vec3::Z * 0.075;
    if t < second {
        let taps = [first, second, MISS, MISS + 1.0];
        return visit(t, taps, page::NEW_SPOTS, HOME, 0.7);
    }
    if t < MISS {
        return hop(t, (second, spots[1]), (MISS, short), 0.16, 0.05);
    }
    let search = ((t - MISS) * 2.0).clamp(0.0, 1.0);
    let hover = short + vec3(0.035 * (search * PI * 2.0).sin(), 0.0, 0.0);
    if t < DROP {
        return hover;
    }
    if t < IMPACT {
        let u = (t - DROP) / (IMPACT - DROP);
        return vec3(
            short.x + (floor.x - short.x) * 0.5 * u,
            short.y + (floor.y - short.y) * u * u,
            short.z + (floor.z - short.z) * 0.5 * u,
        );
    }
    let middle = vec3((short.x + floor.x) * 0.5, BALL, (short.z + floor.z) * 0.5);
    let roll = 1.0 - (1.0 - ((t - IMPACT) / 1.5).clamp(0.0, 1.0)).powi(3);
    let bounce = settle(t, IMPACT, Vec3::ZERO, 0.075).y;
    middle.lerp(floor, roll) + Vec3::Y * bounce
}
