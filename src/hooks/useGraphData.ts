import { useMemo } from "react";

import type { BCMap, Capability, GraphNode, SelectOption } from "../types";
import {
  buildLinks,
  buildNeighborsIndex,
  buildNodes
} from "../utils/graph";

interface UseGraphDataResult {
  nodes: GraphNode[];
  links: ReturnType<typeof buildLinks>;
  capabilityById: Record<string, Capability>;
  neighborsById: ReturnType<typeof buildNeighborsIndex>;
  domainOptions: SelectOption[];
  totalCapabilities: number;
  totalDependencies: number;
}

export const useGraphData = (bcMap: BCMap): UseGraphDataResult =>
  useMemo(() => {
    const nodes = buildNodes(bcMap);
    const links = buildLinks(bcMap);

    const capabilityById = bcMap.capability_model.domains.reduce<
      Record<string, Capability>
    >((accumulator, domain) => {
      domain.capabilities.forEach((capability) => {
        accumulator[capability.id] = capability;
      });

      return accumulator;
    }, {});

    const domainOptions = bcMap.capability_model.domains.map((domain) => ({
      value: domain.id,
      label: `${domain.id} · ${domain.name}`
    }));

    return {
      nodes,
      links,
      capabilityById,
      neighborsById: buildNeighborsIndex(nodes, links),
      domainOptions,
      totalCapabilities: nodes.length,
      totalDependencies: links.length
    };
  }, [bcMap]);
