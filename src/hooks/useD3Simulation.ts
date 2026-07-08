import { useCallback, useEffect, useRef } from "react";
import * as d3 from "d3";

import type { GraphLink, GraphNode, GraphSelection } from "../types";
import { DOMAIN_COLOR } from "../utils/colors";

interface UseD3SimulationArgs {
  width: number;
  height: number;
  nodes: GraphNode[];
  links: GraphLink[];
  visibleNodeIds: Set<string>;
  selection: GraphSelection;
  onNodeSelect: (nodeId: string) => void;
  onCanvasClick: () => void;
}

interface Point {
  x: number;
  y: number;
}

type NodeGroupSelection = d3.Selection<
  SVGGElement,
  GraphNode,
  SVGGElement,
  unknown
>;

type LinkSelection = d3.Selection<
  SVGLineElement,
  GraphLink,
  SVGGElement,
  unknown
>;

const getDomainX = (domain: string, width: number): number => {
  const domainNumber = Number(domain.replace("BC-", "")) - 1;
  const columns = 3;
  const column = domainNumber % columns;
  return ((column + 0.5) * width) / columns;
};

const getDomainY = (domain: string, height: number): number => {
  const domainNumber = Number(domain.replace("BC-", "")) - 1;
  const rows = 3;
  const row = Math.floor(domainNumber / rows);
  return ((row + 0.5) * height) / rows;
};

const resolveNode = (
  value: string | GraphNode,
  nodeById: Map<string, GraphNode>
): GraphNode | undefined => {
  if (typeof value === "string") {
    return nodeById.get(value);
  }

  return value;
};

const getNodePoint = (node: GraphNode): Point => ({
  x: node.x ?? 0,
  y: node.y ?? 0
});

const getEdgePoints = (
  source: GraphNode,
  target: GraphNode
): { sourcePoint: Point; targetPoint: Point } => {
  const start = getNodePoint(source);
  const end = getNodePoint(target);
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY) || 1;
  const unitX = deltaX / distance;
  const unitY = deltaY / distance;

  return {
    sourcePoint: {
      x: start.x + unitX * (source.radius + 2),
      y: start.y + unitY * (source.radius + 2)
    },
    targetPoint: {
      x: end.x - unitX * (target.radius + 8),
      y: end.y - unitY * (target.radius + 8)
    }
  };
};

const buildInitialPositions = (
  nodes: GraphNode[],
  width: number,
  height: number
): void => {
  const grouped = nodes.reduce<Record<string, GraphNode[]>>((accumulator, node) => {
    const domainNodes = accumulator[node.domain] ?? [];
    domainNodes.push(node);
    accumulator[node.domain] = domainNodes;
    return accumulator;
  }, {});

  Object.values(grouped).forEach((domainNodes) => {
    domainNodes.forEach((node, index) => {
      if (typeof node.x === "number" && typeof node.y === "number") {
        return;
      }

      const itemsPerRow = 4;
      const row = Math.floor(index / itemsPerRow);
      const column = index % itemsPerRow;
      const originX = getDomainX(node.domain, width);
      const originY = getDomainY(node.domain, height);
      const offsetX = (column - (itemsPerRow - 1) / 2) * 52;
      const offsetY = (row - 1.5) * 52;

      node.x = originX + offsetX;
      node.y = originY + offsetY;
    });
  });
};

export const useD3Simulation = ({
  width,
  height,
  nodes,
  links,
  visibleNodeIds,
  selection,
  onNodeSelect,
  onCanvasClick
}: UseD3SimulationArgs) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const simulationRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(null);
  const nodeByIdRef = useRef<Map<string, GraphNode>>(new Map());
  const zoomBehaviorRef =
    useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const rootGroupRef =
    useRef<d3.Selection<SVGGElement, unknown, null, undefined> | null>(null);
  const nodeSelectionRef = useRef<NodeGroupSelection | null>(null);
  const linkSelectionRef = useRef<LinkSelection | null>(null);
  const dimensionsRef = useRef({ width, height });
  const selectionRef = useRef(selection);
  const visibleNodeIdsRef = useRef(visibleNodeIds);

  dimensionsRef.current = { width, height };
  selectionRef.current = selection;
  visibleNodeIdsRef.current = visibleNodeIds;

  const applyStyles = useCallback(() => {
    const nodeSelection = nodeSelectionRef.current;
    const linkSelection = linkSelectionRef.current;

    if (!nodeSelection || !linkSelection) {
      return;
    }

    const currentSelection = selectionRef.current;
    const currentVisibleNodeIds = visibleNodeIdsRef.current;
    const selectedNode = currentSelection.selectedId
      ? nodeByIdRef.current.get(currentSelection.selectedId)
      : undefined;
    const selectedDomainColor = selectedNode
      ? DOMAIN_COLOR[selectedNode.domain] ?? "var(--accent)"
      : "var(--accent)";

    const isHighlightedNode = (nodeId: string): boolean => {
      if (!currentSelection.selectedId) {
        return false;
      }

      return (
        nodeId === currentSelection.selectedId ||
        currentSelection.incomingIds.has(nodeId) ||
        currentSelection.outgoingIds.has(nodeId)
      );
    };

    nodeSelection.attr("opacity", (node) => {
      if (currentSelection.selectedId) {
        return isHighlightedNode(node.id) ? 1 : 0.08;
      }

      return currentVisibleNodeIds.has(node.id) ? 1 : 0.08;
    });

    nodeSelection
      .select<SVGCircleElement>("circle")
      .attr("stroke", (node) => {
        if (node.id === currentSelection.selectedId) {
          return DOMAIN_COLOR[node.domain] ?? "var(--accent)";
        }

        if (
          currentSelection.selectedId &&
          (currentSelection.incomingIds.has(node.id) ||
            currentSelection.outgoingIds.has(node.id))
        ) {
          return DOMAIN_COLOR[node.domain] ?? "var(--panel-border)";
        }

        return "rgba(255,255,255,0.18)";
      })
      .attr("stroke-width", (node) => {
        if (node.id === currentSelection.selectedId) {
          return 4;
        }

        if (
          currentSelection.selectedId &&
          (currentSelection.incomingIds.has(node.id) ||
            currentSelection.outgoingIds.has(node.id))
        ) {
          return 2.5;
        }

        return 1.5;
      })
      .attr("stroke-dasharray", (node) => {
        if (currentSelection.outgoingIds.has(node.id)) {
          return "8 4";
        }

        if (currentSelection.incomingIds.has(node.id)) {
          return "2 4";
        }

        return null;
      });

    linkSelection
      .attr("opacity", (link) => {
        const isVisible =
          currentVisibleNodeIds.has(link.sourceId) &&
          currentVisibleNodeIds.has(link.targetId);

        if (!currentSelection.selectedId) {
          return isVisible ? 0.58 : 0.08;
        }

        return link.sourceId === currentSelection.selectedId ||
          link.targetId === currentSelection.selectedId
          ? 1
          : 0.04;
      })
      .attr("stroke", (link) => {
        if (
          currentSelection.selectedId &&
          (link.sourceId === currentSelection.selectedId ||
            link.targetId === currentSelection.selectedId)
        ) {
          return selectedDomainColor;
        }

        return "rgba(137, 151, 175, 0.7)";
      })
      .attr("stroke-width", (link) => {
        if (
          currentSelection.selectedId &&
          (link.sourceId === currentSelection.selectedId ||
            link.targetId === currentSelection.selectedId)
        ) {
          return 2;
        }

        return currentVisibleNodeIds.has(link.sourceId) &&
          currentVisibleNodeIds.has(link.targetId)
          ? 1.2
          : 1;
      });
  }, []);

  useEffect(() => {
    if (!svgRef.current) {
      return;
    }

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const simulationNodes = nodes.map((node) => ({ ...node }));
    const simulationLinks = links.map((link) => ({ ...link }));
    const nodeById = new Map(simulationNodes.map((node) => [node.id, node]));
    nodeByIdRef.current = nodeById;

    buildInitialPositions(simulationNodes, width, height);

    svg
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("aria-label", "Mapa de business capabilities")
      .style("cursor", "grab");

    svg.on("click", () => {
      onCanvasClick();
    });

    const defs = svg.append("defs");
    const uniqueRadii = Array.from(
      new Set(simulationNodes.map((node) => Math.round(node.radius)))
    );

    uniqueRadii.forEach((radius) => {
      defs
        .append("marker")
        .attr("id", `arrow-${radius}`)
        .attr("viewBox", "0 -5 10 10")
        .attr("refX", radius + 8)
        .attr("refY", 0)
        .attr("markerWidth", 8)
        .attr("markerHeight", 8)
        .attr("orient", "auto-start-reverse")
        .append("path")
        .attr("d", "M0,-5L10,0L0,5")
        .attr("fill", "currentColor");
    });

    const rootGroup = svg.append("g").attr("class", "graph-root");
    rootGroupRef.current = rootGroup;

    const linksLayer = rootGroup.append("g").attr("class", "graph-links");
    const nodesLayer = rootGroup.append("g").attr("class", "graph-nodes");

    const linkSelection = linksLayer
      .selectAll<SVGLineElement, GraphLink>("line")
      .data(simulationLinks, (link) => link.id)
      .join("line")
      .attr("class", "graph-link")
      .attr("stroke-linecap", "round")
      .attr("marker-end", (link) => {
        const targetNode = nodeById.get(link.targetId);
        return `url(#arrow-${Math.round(targetNode?.radius ?? 18)})`;
      });

    const nodeSelection = nodesLayer
      .selectAll<SVGGElement, GraphNode>("g")
      .data(simulationNodes, (node) => node.id)
      .join((enter) => {
        const group = enter
          .append("g")
          .attr("class", "graph-node")
          .attr("tabindex", 0)
          .attr("role", "button");

        group
          .append("circle")
          .attr("r", (node) => node.radius)
          .attr("fill", (node) => DOMAIN_COLOR[node.domain] ?? "var(--accent)")
          .style("filter", "drop-shadow(0 10px 18px rgba(15, 23, 42, 0.28))");

        group
          .append("text")
          .attr("class", "graph-node-label")
          .attr("text-anchor", "middle")
          .attr("dy", (node) => node.radius + 16)
          .text((node) => node.id);

        return group;
      })
      .attr("aria-label", (node) => `${node.id} ${node.name}`)
      .on("click", (event, node) => {
        event.stopPropagation();
        onNodeSelect(node.id);
      })
      .on("keydown", (event, node) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onNodeSelect(node.id);
        }
      });

    const simulation = d3
      .forceSimulation<GraphNode>(simulationNodes)
      .force(
        "link",
        d3
          .forceLink<GraphNode, GraphLink>(simulationLinks)
          .id((node) => node.id)
          .distance(120)
          .strength(0.4)
      )
      .force("charge", d3.forceManyBody().strength(-320))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide<GraphNode>().radius((node) => node.radius + 16))
      .force(
        "x",
        d3.forceX<GraphNode>((node) => getDomainX(node.domain, width)).strength(0.12)
      )
      .force(
        "y",
        d3.forceY<GraphNode>((node) => getDomainY(node.domain, height)).strength(0.1)
      )
      .alpha(1)
      .alphaDecay(0.045);

    const zoomBehavior = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.35, 3.2])
      .on("zoom", (event) => {
        rootGroup.attr("transform", event.transform.toString());
      });

    zoomBehaviorRef.current = zoomBehavior;
    svg.call(zoomBehavior).on("dblclick.zoom", null);

    const dragBehavior = d3
      .drag<SVGGElement, GraphNode>()
      .on("start", (event, node) => {
        if (!event.active) {
          simulation.alphaTarget(0.2).restart();
        }

        node.fx = node.x ?? 0;
        node.fy = node.y ?? 0;
      })
      .on("drag", (event, node) => {
        node.fx = event.x;
        node.fy = event.y;
      })
      .on("end", (event, node) => {
        if (!event.active) {
          simulation.alphaTarget(0);
        }

        node.fx = null;
        node.fy = null;
      });

    nodeSelection.call(dragBehavior);

    let frame = 0;

    const paint = () => {
      frame = 0;

      linkSelection
        .attr("x1", (link) => {
          const source = resolveNode(link.source, nodeById);
          const target = resolveNode(link.target, nodeById);
          if (!source || !target) {
            return 0;
          }

          return getEdgePoints(source, target).sourcePoint.x;
        })
        .attr("y1", (link) => {
          const source = resolveNode(link.source, nodeById);
          const target = resolveNode(link.target, nodeById);
          if (!source || !target) {
            return 0;
          }

          return getEdgePoints(source, target).sourcePoint.y;
        })
        .attr("x2", (link) => {
          const source = resolveNode(link.source, nodeById);
          const target = resolveNode(link.target, nodeById);
          if (!source || !target) {
            return 0;
          }

          return getEdgePoints(source, target).targetPoint.x;
        })
        .attr("y2", (link) => {
          const source = resolveNode(link.source, nodeById);
          const target = resolveNode(link.target, nodeById);
          if (!source || !target) {
            return 0;
          }

          return getEdgePoints(source, target).targetPoint.y;
        });

      nodeSelection.attr(
        "transform",
        (node) => `translate(${node.x ?? 0}, ${node.y ?? 0})`
      );
    };

    simulation.on("tick", () => {
      if (frame !== 0) {
        return;
      }

      frame = window.requestAnimationFrame(paint);
    });

    simulationRef.current = simulation;
    nodeSelectionRef.current = nodeSelection;
    linkSelectionRef.current = linkSelection;
    paint();
    applyStyles();

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }

      simulation.stop();
      simulationRef.current = null;
      nodeSelectionRef.current = null;
      linkSelectionRef.current = null;
      svg.on(".zoom", null);
      svg.on("click", null);
      svg.selectAll("*").remove();
    };
  }, [applyStyles, height, links, nodes, onCanvasClick, onNodeSelect, width]);

  useEffect(() => {
    applyStyles();
  }, [applyStyles]);

  const resetZoom = useCallback(() => {
    if (!svgRef.current || !zoomBehaviorRef.current) {
      return;
    }

    d3.select(svgRef.current)
      .transition()
      .duration(350)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  }, []);

  const focusNode = useCallback((nodeId: string) => {
    if (!svgRef.current || !zoomBehaviorRef.current) {
      return;
    }

    const node = nodeByIdRef.current.get(nodeId);
    if (!node) {
      return;
    }

    const scale = 1.45;
    const transform = d3.zoomIdentity
      .translate(
        dimensionsRef.current.width / 2 - (node.x ?? 0) * scale,
        dimensionsRef.current.height / 2 - (node.y ?? 0) * scale
      )
      .scale(scale);

    d3.select(svgRef.current)
      .transition()
      .duration(420)
      .call(zoomBehaviorRef.current.transform, transform);
  }, []);

  return {
    svgRef,
    resetZoom,
    focusNode
  };
};
