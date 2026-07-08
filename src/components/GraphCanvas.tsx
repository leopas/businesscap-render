import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from "react";

import { useD3Simulation } from "../hooks/useD3Simulation";
import type { GraphLink, GraphNode, GraphSelection } from "../types";

export interface GraphCanvasHandle {
  focusNode: (nodeId: string) => void;
  resetZoom: () => void;
  getSvgElement: () => SVGSVGElement | null;
}

interface GraphCanvasProps {
  nodes: GraphNode[];
  links: GraphLink[];
  visibleNodeIds: Set<string>;
  selection: GraphSelection;
  onNodeSelect: (nodeId: string) => void;
  onCanvasClick: () => void;
}

const MIN_WIDTH = 720;
const MIN_HEIGHT = 620;

const GraphCanvas = forwardRef<GraphCanvasHandle, GraphCanvasProps>(
  ({ nodes, links, visibleNodeIds, selection, onNodeSelect, onCanvasClick }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [size, setSize] = useState({ width: 1200, height: 860 });

    useEffect(() => {
      const container = containerRef.current;
      if (!container) {
        return;
      }

      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) {
          return;
        }

        setSize({
          width: Math.max(entry.contentRect.width, MIN_WIDTH),
          height: Math.max(entry.contentRect.height, MIN_HEIGHT)
        });
      });

      observer.observe(container);

      return () => {
        observer.disconnect();
      };
    }, []);

    const stableVisibleIds = useMemo(
      () => new Set(visibleNodeIds),
      [visibleNodeIds]
    );

    const { svgRef, resetZoom, focusNode } = useD3Simulation({
      width: size.width,
      height: size.height,
      nodes,
      links,
      visibleNodeIds: stableVisibleIds,
      selection,
      onNodeSelect,
      onCanvasClick
    });

    useImperativeHandle(
      ref,
      () => ({
        focusNode,
        resetZoom,
        getSvgElement: () => svgRef.current
      }),
      [focusNode, resetZoom]
    );

    return (
      <section className="graph-shell">
        <div className="graph-toolbar-inline">
          <button
            type="button"
            className="secondary-button"
            onClick={resetZoom}
          >
            Resetar zoom
          </button>
        </div>

        <div ref={containerRef} className="graph-canvas-wrapper">
          <svg ref={svgRef} className="graph-canvas" />
        </div>
      </section>
    );
  }
);

GraphCanvas.displayName = "GraphCanvas";

export default GraphCanvas;
