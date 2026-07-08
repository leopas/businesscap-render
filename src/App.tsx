import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import DetailPanel from "./components/DetailPanel";
import GraphCanvas, { type GraphCanvasHandle } from "./components/GraphCanvas";
import Legend from "./components/Legend";
import Toolbar from "./components/Toolbar";
import { useGraphData } from "./hooks/useGraphData";
import defaultBcMapJson from "./data/default-bc-map.json";
import type { BCMap, FiltersState, GraphSelection, GraphNode } from "./types";
import { exportJSON, exportSVG } from "./utils/export";
import { matchesSearch } from "./utils/graph";

const defaultBcMap = defaultBcMapJson as BCMap;

const INITIAL_FILTERS: FiltersState = {
  domain: "Todos",
  status: "Todos",
  buildVsBuy: "Todos",
  search: ""
};

const isValidBCMap = (value: unknown): value is BCMap => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<BCMap>;
  return Boolean(
    candidate.capability_model &&
      Array.isArray(candidate.capability_model.domains) &&
      typeof candidate.organization === "string" &&
      typeof candidate.version === "string"
  );
};

const App = () => {
  const canvasRef = useRef<GraphCanvasHandle | null>(null);
  const [bcMap, setBcMap] = useState<BCMap>(defaultBcMap);
  const [filters, setFilters] = useState<FiltersState>(INITIAL_FILTERS);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const {
    nodes,
    links,
    capabilityById,
    neighborsById,
    domainOptions,
    totalCapabilities,
    totalDependencies
  } = useGraphData(bcMap);

  const nodeLookup = useMemo(
    () =>
      nodes.reduce<Record<string, GraphNode>>((accumulator, node) => {
        accumulator[node.id] = node;
        return accumulator;
      }, {}),
    [nodes]
  );

  const visibleNodeIds = useMemo(() => {
    return new Set(
      nodes
        .filter((node) => {
          const matchesDomain =
            filters.domain === "Todos" || node.domain === filters.domain;
          const matchesStatus =
            filters.status === "Todos" || node.status === filters.status;
          const matchesBuild =
            filters.buildVsBuy === "Todos" || node.buildVsBuy === filters.buildVsBuy;

          return (
            matchesDomain &&
            matchesStatus &&
            matchesBuild &&
            matchesSearch(node, filters.search)
          );
        })
        .map((node) => node.id)
    );
  }, [filters, nodes]);

  const selection = useMemo<GraphSelection>(() => {
    if (!selectedNodeId) {
      return {
        selectedId: null,
        incomingIds: new Set<string>(),
        outgoingIds: new Set<string>()
      };
    }

    const neighbors = neighborsById[selectedNodeId] ?? {
      incoming: [],
      outgoing: []
    };

    return {
      selectedId: selectedNodeId,
      incomingIds: new Set(neighbors.incoming),
      outgoingIds: new Set(neighbors.outgoing)
    };
  }, [neighborsById, selectedNodeId]);

  const selectedNode = selectedNodeId ? nodeLookup[selectedNodeId] ?? null : null;
  const selectedCapability = selectedNodeId
    ? capabilityById[selectedNodeId] ?? null
    : null;
  const selectedNeighbors = selectedNodeId
    ? neighborsById[selectedNodeId] ?? null
    : null;

  useEffect(() => {
    if (selectedNodeId && !nodeLookup[selectedNodeId]) {
      setSelectedNodeId(null);
    }
  }, [nodeLookup, selectedNodeId]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [toastMessage]);

  const clearSelection = useCallback((): void => {
    setSelectedNodeId(null);
  }, []);

  const handleFocusNode = useCallback((nodeId: string): void => {
    setSelectedNodeId(nodeId);
    window.requestAnimationFrame(() => {
      canvasRef.current?.focusNode(nodeId);
    });
  }, []);

  const handleLoadJson = async (file: File): Promise<void> => {
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as unknown;

      if (!isValidBCMap(parsed)) {
        throw new Error(
          "JSON inválido: o arquivo precisa conter capability_model.domains."
        );
      }

      setBcMap(parsed);
      setSelectedNodeId(null);
      setToastMessage(`Dataset carregado: ${file.name}`);
    } catch (error) {
      setToastMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar o JSON informado."
      );
    }
  };

  const handleExportSvg = (): void => {
    const svgElement = canvasRef.current?.getSvgElement();
    if (!svgElement) {
      setToastMessage("O SVG ainda não está pronto para exportação.");
      return;
    }

    exportSVG(svgElement, "bc-visualizer.svg");
  };

  const handleExportJson = (): void => {
    exportJSON(bcMap, "bc-visualizer-data.json");
  };

  return (
    <div className="app-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">Business Capabilities Visualizer</p>
          <h1>{bcMap.organization}</h1>
          <p className="header-copy">
            Modelo {bcMap.capability_model.L0} · versão {bcMap.version} · referência{" "}
            {bcMap.reference_date}
          </p>
        </div>

        <div className="header-stats">
          <div className="stat-card">
            <span>Capabilities</span>
            <strong>{totalCapabilities}</strong>
          </div>
          <div className="stat-card">
            <span>Dependências</span>
            <strong>{totalDependencies}</strong>
          </div>
          <div className="stat-card">
            <span>Visíveis</span>
            <strong>{visibleNodeIds.size}</strong>
          </div>
        </div>
      </header>

      <Toolbar
        filters={filters}
        domainOptions={domainOptions}
        onFiltersChange={setFilters}
        onLoadJson={handleLoadJson}
        onExportSvg={handleExportSvg}
        onExportJson={handleExportJson}
      />

      <main className="content-grid">
        <section className="graph-column">
          <GraphCanvas
            ref={canvasRef}
            nodes={nodes}
            links={links}
            visibleNodeIds={visibleNodeIds}
            selection={selection}
            onNodeSelect={setSelectedNodeId}
            onCanvasClick={clearSelection}
          />

          <Legend
            domains={bcMap.capability_model.domains.map((domain) => ({
              id: domain.id,
              name: domain.name
            }))}
          />
        </section>

        <DetailPanel
          node={selectedNode}
          capability={selectedCapability}
          neighbors={selectedNeighbors}
          nodeLookup={nodeLookup}
          onFocusNode={handleFocusNode}
        />
      </main>

      {toastMessage ? <div className="toast">{toastMessage}</div> : null}
    </div>
  );
};

export default App;
