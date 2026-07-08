import type {
  BCMap,
  Capability,
  Domain,
  GraphLink,
  GraphNeighbors,
  GraphNode
} from "../types";

const BASE_RADIUS = 18;
const MAX_RADIUS = 34;

const normalizeText = (value: string): string =>
  value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export const getNodeRadius = (inDegree: number): number =>
  Math.min(BASE_RADIUS + inDegree * 1.8, MAX_RADIUS);

export const flattenCapabilities = (
  bcMap: BCMap
): Array<{ capability: Capability; domain: Domain }> =>
  bcMap.capability_model.domains.flatMap((domain) =>
    domain.capabilities.map((capability) => ({ capability, domain }))
  );

export const buildNodes = (bcMap: BCMap): GraphNode[] => {
  const incomingCount = new Map<string, number>();

  flattenCapabilities(bcMap).forEach(({ capability }) => {
    capability.dependencies.forEach((dependencyId) => {
      incomingCount.set(
        dependencyId,
        (incomingCount.get(dependencyId) ?? 0) + 1
      );
    });
  });

  return flattenCapabilities(bcMap).map(({ capability, domain }) => {
    const inDegree = incomingCount.get(capability.id) ?? 0;

    return {
      id: capability.id,
      name: capability.name,
      description: capability.description,
      domain: domain.id,
      domainName: domain.name,
      valueDriver: capability.value_driver,
      maturityTarget: capability.maturity_target,
      dependencies: capability.dependencies,
      regulatoryAnchor: capability.regulatory_anchor,
      techEnablers: capability.tech_enablers,
      genaiOpportunity: capability.genai_opportunity,
      buildVsBuy: capability.build_vs_buy,
      status: capability.status,
      inDegree,
      outDegree: capability.dependencies.length,
      radius: getNodeRadius(inDegree)
    };
  });
};

export const buildLinks = (bcMap: BCMap): GraphLink[] => {
  const nodeIds = new Set(flattenCapabilities(bcMap).map(({ capability }) => capability.id));

  return flattenCapabilities(bcMap).flatMap(({ capability }) =>
    capability.dependencies
      .filter((dependencyId) => nodeIds.has(dependencyId))
      .map((dependencyId) => ({
        id: `${capability.id}->${dependencyId}`,
        source: capability.id,
        target: dependencyId,
        sourceId: capability.id,
        targetId: dependencyId
      }))
  );
};

export const getNeighbors = (
  nodeId: string,
  links: GraphLink[]
): GraphNeighbors => {
  const incoming: string[] = [];
  const outgoing: string[] = [];

  links.forEach((link) => {
    if (link.sourceId === nodeId) {
      outgoing.push(link.targetId);
    }

    if (link.targetId === nodeId) {
      incoming.push(link.sourceId);
    }
  });

  return {
    incoming,
    outgoing
  };
};

export const buildNeighborsIndex = (
  nodes: GraphNode[],
  links: GraphLink[]
): Record<string, GraphNeighbors> =>
  nodes.reduce<Record<string, GraphNeighbors>>((accumulator, node) => {
    accumulator[node.id] = getNeighbors(node.id, links);
    return accumulator;
  }, {});

export const matchesSearch = (node: GraphNode, term: string): boolean => {
  if (!term.trim()) {
    return true;
  }

  const haystack = normalizeText(
    `${node.id} ${node.name} ${node.description} ${node.domainName}`
  );

  return haystack.includes(normalizeText(term));
};
