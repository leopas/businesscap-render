import type { BCMap } from "../types";

const triggerDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

const copyComputedStyles = (source: Element, target: Element): void => {
  const computed = window.getComputedStyle(source);
  const style = Array.from(computed).reduce((accumulator, property) => {
    return `${accumulator}${property}:${computed.getPropertyValue(property)};`;
  }, "");

  target.setAttribute("style", style);

  const sourceChildren = Array.from(source.children);
  const targetChildren = Array.from(target.children);

  sourceChildren.forEach((child, index) => {
    const targetChild = targetChildren[index];
    if (targetChild) {
      copyComputedStyles(child, targetChild);
    }
  });
};

export const exportJSON = (data: BCMap, filename = "bc-map.json"): void => {
  const payload = JSON.stringify(data, null, 2);
  triggerDownload(
    new Blob([payload], { type: "application/json;charset=utf-8" }),
    filename
  );
};

export const exportSVG = (
  svgElement: SVGSVGElement,
  filename = "bc-visualizer.svg"
): void => {
  const clonedSvg = svgElement.cloneNode(true);

  if (!(clonedSvg instanceof SVGSVGElement)) {
    return;
  }

  copyComputedStyles(svgElement, clonedSvg);
  clonedSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clonedSvg.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");

  const serializer = new XMLSerializer();
  const serialized = serializer.serializeToString(clonedSvg);
  const svgBlob = new Blob([serialized], {
    type: "image/svg+xml;charset=utf-8"
  });

  triggerDownload(svgBlob, filename);
};
