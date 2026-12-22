import { useLayoutEffect, useRef } from "preact/hooks";

/**
 * Leader lines, the thread that runs through this design. Any element with data-to="view,x,y" inside the same .plate
 * gets a line to that point, given in the artwork's own coordinates. data-from sets which side it leaves the word on.
 */
export function Leaders({ redraw }: { redraw?: unknown }) {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const svg = ref.current!;
    const plate = svg.closest<HTMLElement>(".plate")!;
    const draw = () => {
      const box = plate.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      const parts = [...plate.querySelectorAll<HTMLElement>("[data-to]")].flatMap((word) => {
        const [view, x, y] = word.dataset.to!.split(",");
        const fig = plate.querySelector<SVGSVGElement>(`[data-fig="${view}"]`);
        const matrix = fig?.getScreenCTM();
        // The first line of the word itself: a wrapped name's own box is as wide as the column.
        const text = document.createRange();
        text.selectNodeContents(word);
        const r = text.getClientRects()[0];
        if (!matrix || !r?.width) return [];
        const end = new DOMPoint(Number(x), Number(y)).matrixTransform(matrix);
        const [ex, ey] = [end.x - box.x, end.y - box.y];
        const [left, right, top] = [r.x - box.x, r.right - box.x, r.y - box.y];
        const main = word.dataset.main !== undefined;
        const gap = main ? 10 : 5;
        const above = main && ey < top - 20 && innerWidth < 900;
        const sx = above ? Math.min(right + gap, box.width - 12) : word.dataset.from === "left" ? left - gap : right + gap;
        const sy = top + (main ? (above ? 18 : r.height / 2) : 13);
        // On a laptop the line runs level to the edge of the text before turning, so it never crosses the words below.
        const column = main && innerWidth >= 900 ? word.closest("article")!.getBoundingClientRect().right - box.x + 12 : 0;
        const turn = column > sx && column < ex ? `${column},${sy} ` : "";
        return [
          `<g class="${main ? "main" : ""}"><polyline pathLength="1" points="${sx},${sy} ${turn}${ex},${ey}"/><circle cx="${ex}" cy="${ey}" r="${main ? 4.5 : 2.6}"/></g>`,
        ];
      });
      svg.innerHTML = parts.join("");
    };
    draw();
    void document.fonts?.ready.then(draw);
    const watch = new ResizeObserver(draw);
    watch.observe(plate);
    return () => watch.disconnect();
  }, [redraw]);
  return <svg class="leaders" aria-hidden="true" ref={ref} />;
}
