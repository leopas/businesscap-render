import { DOMAIN_COLOR } from "../utils/colors";

interface LegendProps {
  domains: Array<{ id: string; name: string }>;
}

const Legend = ({ domains }: LegendProps) => (
  <aside className="legend">
    <h3>Legenda</h3>
    <div className="legend-list">
      {domains.map((domain) => (
        <div key={domain.id} className="legend-item">
          <span
            className="legend-swatch"
            style={{ backgroundColor: DOMAIN_COLOR[domain.id] ?? "#94a3b8" }}
          />
          <span>
            {domain.id} · {domain.name}
          </span>
        </div>
      ))}
    </div>
    <p className="legend-note">→ depende de</p>
    <p className="legend-note">Nó pequeno = poucos vínculos</p>
    <p className="legend-note">Nó grande = hub estrutural</p>
  </aside>
);

export default Legend;
