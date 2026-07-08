import type { Capability, GraphNeighbors, GraphNode } from "../types";
import { DOMAIN_COLOR, STATUS_COLOR } from "../utils/colors";

interface DetailPanelProps {
  node: GraphNode | null;
  capability: Capability | null;
  neighbors: GraphNeighbors | null;
  nodeLookup: Record<string, GraphNode>;
  onFocusNode: (nodeId: string) => void;
}

const DetailPanel = ({
  node,
  capability,
  neighbors,
  nodeLookup,
  onFocusNode
}: DetailPanelProps) => {
  if (!node || !capability || !neighbors) {
    return (
      <aside className="detail-panel empty" role="region" aria-label="Detalhes da capability">
        <h2>Detalhes da capability</h2>
        <p>
          Selecione um nó para inspecionar descrição, dependências, status e
          atributos regulatórios.
        </p>
      </aside>
    );
  }

  const outgoingNodes = neighbors.outgoing
    .map((nodeId) => nodeLookup[nodeId])
    .filter((item): item is GraphNode => Boolean(item));
  const incomingNodes = neighbors.incoming
    .map((nodeId) => nodeLookup[nodeId])
    .filter((item): item is GraphNode => Boolean(item));

  return (
    <aside className="detail-panel" role="region" aria-label={`Detalhes de ${node.id}`}>
      <div className="detail-header">
        <div>
          <p className="eyebrow">{node.domain}</p>
          <h2>
            {node.id} · {node.name}
          </h2>
        </div>

        <span
          className="status-badge"
          style={{
            backgroundColor: `${STATUS_COLOR[node.status] ?? "#64748b"}22`,
            color: STATUS_COLOR[node.status] ?? "#64748b",
            borderColor: `${STATUS_COLOR[node.status] ?? "#64748b"}55`
          }}
        >
          {node.status}
        </span>
      </div>

      <section className="detail-section">
        <div className="detail-meta-grid">
          <div>
            <span>Domínio</span>
            <strong style={{ color: DOMAIN_COLOR[node.domain] ?? "inherit" }}>
              {node.domain} · {node.domainName}
            </strong>
          </div>
          <div>
            <span>Value driver</span>
            <strong>{capability.value_driver}</strong>
          </div>
          <div>
            <span>Maturity target</span>
            <strong>{capability.maturity_target}</strong>
          </div>
          <div>
            <span>Build vs Buy</span>
            <strong>{capability.build_vs_buy}</strong>
          </div>
        </div>
      </section>

      <section className="detail-section">
        <h3>Descrição</h3>
        <p>{capability.description}</p>
      </section>

      <section className="detail-section">
        <h3>Âncora regulatória</h3>
        <p>{capability.regulatory_anchor}</p>
      </section>

      {capability.genai_opportunity ? (
        <section className="detail-section genai-highlight">
          <h3>Oportunidade GenAI</h3>
          <p>{capability.genai_opportunity}</p>
        </section>
      ) : null}

      <section className="detail-section">
        <h3>Dependências de saída</h3>
        <div className="chip-list">
          {outgoingNodes.length > 0 ? (
            outgoingNodes.map((dependencyNode) => (
              <button
                key={dependencyNode.id}
                type="button"
                className="dependency-chip outgoing"
                onClick={() => onFocusNode(dependencyNode.id)}
              >
                {dependencyNode.id} · {dependencyNode.name}
              </button>
            ))
          ) : (
            <p className="muted">Esta capability não depende de outras.</p>
          )}
        </div>
      </section>

      <section className="detail-section">
        <h3>Dependências de entrada</h3>
        <div className="chip-list">
          {incomingNodes.length > 0 ? (
            incomingNodes.map((dependencyNode) => (
              <button
                key={dependencyNode.id}
                type="button"
                className="dependency-chip incoming"
                onClick={() => onFocusNode(dependencyNode.id)}
              >
                {dependencyNode.id} · {dependencyNode.name}
              </button>
            ))
          ) : (
            <p className="muted">Nenhuma capability depende diretamente deste nó.</p>
          )}
        </div>
      </section>
    </aside>
  );
};

export default DetailPanel;
