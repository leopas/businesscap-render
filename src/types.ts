export type MaturityTarget =
  | "Inicial"
  | "Definido"
  | "Gerenciado"
  | "Otimizado";

export type BuildVsBuy = "Build" | "Buy" | "Partner";

export type CapabilityStatus =
  | "Existente"
  | "Em desenvolvimento"
  | "Planejada"
  | "Em aprovação regulatória";

export interface Capability {
  id: string;
  name: string;
  description: string;
  value_driver: string;
  maturity_target: MaturityTarget;
  dependencies: string[];
  regulatory_anchor: string;
  tech_enablers: string[];
  genai_opportunity: string | null;
  build_vs_buy: BuildVsBuy;
  status: CapabilityStatus;
}

export interface Domain {
  id: string;
  name: string;
  description: string;
  capabilities: Capability[];
}

export interface BCMap {
  organization: string;
  version: string;
  reference_date: string;
  capability_model: {
    L0: string;
    domains: Domain[];
  };
}

export interface GraphNode {
  id: string;
  name: string;
  description: string;
  domain: string;
  domainName: string;
  valueDriver: string;
  maturityTarget: MaturityTarget;
  dependencies: string[];
  regulatoryAnchor: string;
  techEnablers: string[];
  genaiOpportunity: string | null;
  buildVsBuy: BuildVsBuy;
  status: CapabilityStatus;
  inDegree: number;
  outDegree: number;
  radius: number;
  index?: number;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphLink {
  id: string;
  source: string | GraphNode;
  target: string | GraphNode;
  sourceId: string;
  targetId: string;
}

export interface GraphNeighbors {
  incoming: string[];
  outgoing: string[];
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export interface FiltersState {
  domain: string;
  status: string;
  buildVsBuy: string;
  search: string;
}

export interface SelectOption {
  label: string;
  value: string;
}

export interface GraphSelection {
  selectedId: string | null;
  incomingIds: Set<string>;
  outgoingIds: Set<string>;
}
