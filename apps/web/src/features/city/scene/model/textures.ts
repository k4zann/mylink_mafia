import { CanvasTexture, SRGBColorSpace } from "three";

function paint(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A round spot that fades out, for shadows under people and light under lamps. */
export const spotTexture = () =>
  paint(128, 128, (context) => {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.72)");
    gradient.addColorStop(0.7, "rgba(255,255,255,0.2)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  });

/** The three best teams of the week, for the board in the square. */
export const leadersTexture = (leaders: { name: string; score: number }[]) =>
  paint(640, 480, (context) => {
    const font = getComputedStyle(document.body).fontFamily || "sans-serif";
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, 640, 480);
    context.textBaseline = "middle";
    context.fillStyle = "#7485ad";
    context.font = `600 46px ${font}`;
    context.fillText("Лидеры недели", 48, 68, 544);
    leaders.slice(0, 3).forEach(({ name, score }, index) => {
      const y = 166 + index * 112;
      context.fillStyle = ["#f2bc3e", "#c3cfec", "#e5b08a"][index];
      context.beginPath();
      context.arc(82, y, 36, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#1f2a47";
      context.textAlign = "center";
      context.font = `700 46px ${font}`;
      context.fillText(String(index + 1), 82, y + 3);
      context.textAlign = "left";
      context.font = `700 60px ${font}`;
      context.fillText(name, 142, y + 3, 330);
      context.textAlign = "right";
      context.fillStyle = "#008eff";
      context.fillText(String(score), 596, y + 3);
      context.textAlign = "left";
    });
  });
