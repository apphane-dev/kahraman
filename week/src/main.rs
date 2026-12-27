use fframes::{
    CombinedMediaProvider, EncoderOptions, MediaProvider, RenderOptions, StaticMediaProvider, cli,
};
use fframes_skia_renderer::{SkiaFFramesRenderer, SkiaPipelineConfig, metal::SkiaMetalCtx};
use kahraman_week::{DisplayFonts, Film, Fonts, HEIGHT, WIDTH, score};
use std::process::ExitCode;

fn main() -> Result<ExitCode, Box<dyn std::error::Error>> {
    let fonts = Fonts::prepare()?;
    let display = DisplayFonts::prepare()?;
    let music = fframes::DynamicMediaProvider::default().with_audio("One week", score());
    let media = CombinedMediaProvider::from([&fonts as &dyn MediaProvider, &display, &music]);
    let gpu = SkiaMetalCtx::new(WIDTH, HEIGHT)?;
    let renderer = SkiaFFramesRenderer::new_metal(&gpu, SkiaPipelineConfig::default())?;
    Ok(cli::new(
        &Film::default(),
        RenderOptions {
            media: Some(&media),
            default_font: "Space Grotesk",
            video_encoder_options: EncoderOptions {
                preferred_encoder: Some("libx264"),
                codec_params: Some(&[("crf", "16"), ("preset", "medium"), ("tune", "animation")]),
                ..Default::default()
            },
            ..Default::default()
        },
    )
    .backend(renderer)
    .preview(fframes_native_player::cli_preview)
    .default_output("kahraman-one-week.mp4")
    .run())
}
