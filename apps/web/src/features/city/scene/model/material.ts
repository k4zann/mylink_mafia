import { FrontSide, MeshLambertMaterial } from "three";

/** 0 by day, 1 at night. Every clay material reads it, so windows light up together. */
export const nightUniform = { value: 0 };

function createClay() {
  const material = new MeshLambertMaterial({
    vertexColors: true,
    // Plates have no underside, so their lit side has to cast the shadow.
    shadowSide: FrontSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = nightUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 glow;\nvarying vec3 vGlow;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvGlow = glow;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uNight;\nvarying vec3 vGlow;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vGlow * uNight;
        // Blue moonlight turns strong colours black, so they keep some of their own light.
        float strength = clamp(max(max(vColor.r, vColor.g) - vColor.b, vColor.r - vColor.g), 0.0, 1.0);
        totalEmissiveRadiance += vColor.rgb * strength * uNight * 0.42;`,
      );
  };
  return material;
}

/** Draws everything made with `Shapes`. */
export const clayMaterial = createClay();
