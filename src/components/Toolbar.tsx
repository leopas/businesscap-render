import { useEffect, useRef, useState } from "react";

import type { FiltersState, SelectOption } from "../types";

interface ToolbarProps {
  filters: FiltersState;
  domainOptions: SelectOption[];
  onFiltersChange: (next: FiltersState) => void;
  onLoadJson: (file: File) => void;
  onExportSvg: () => void;
  onExportJson: () => void;
}

const STATUS_OPTIONS: SelectOption[] = [
  { value: "Todos", label: "Todos os status" },
  { value: "Existente", label: "Existente" },
  { value: "Em desenvolvimento", label: "Em desenvolvimento" },
  { value: "Planejada", label: "Planejada" },
  {
    value: "Em aprovação regulatória",
    label: "Em aprovação regulatória"
  }
];

const BUILD_OPTIONS: SelectOption[] = [
  { value: "Todos", label: "Todos os modelos" },
  { value: "Build", label: "Build" },
  { value: "Buy", label: "Buy" },
  { value: "Partner", label: "Partner" }
];

const Toolbar = ({
  filters,
  domainOptions,
  onFiltersChange,
  onLoadJson,
  onExportSvg,
  onExportJson
}: ToolbarProps) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const latestFiltersRef = useRef(filters);
  const [search, setSearch] = useState(filters.search);

  useEffect(() => {
    latestFiltersRef.current = filters;
  }, [filters]);

  useEffect(() => {
    setSearch(filters.search);
  }, [filters.search]);

  useEffect(() => {
    if (search === latestFiltersRef.current.search) {
      return;
    }

    const timeout = window.setTimeout(() => {
      onFiltersChange({
        ...latestFiltersRef.current,
        search
      });
    }, 200);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [onFiltersChange, search]);

  return (
    <section className="toolbar">
      <div className="toolbar-group">
        <label className="control-field">
          <span>Domínio</span>
          <select
            value={filters.domain}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                domain: event.target.value
              })
            }
          >
            <option value="Todos">Todos</option>
            {domainOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="control-field">
          <span>Status</span>
          <select
            value={filters.status}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                status: event.target.value
              })
            }
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="control-field">
          <span>Build vs Buy</span>
          <select
            value={filters.buildVsBuy}
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                buildVsBuy: event.target.value
              })
            }
          >
            {BUILD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="control-field search-field">
          <span>Busca</span>
          <input
            type="search"
            placeholder="ID, nome ou descrição"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>

      <div className="toolbar-group toolbar-actions">
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              onLoadJson(file);
            }

            event.target.value = "";
          }}
        />

        <button
          type="button"
          className="secondary-button"
          onClick={() => inputRef.current?.click()}
        >
          Carregar JSON
        </button>
        <button type="button" className="secondary-button" onClick={onExportSvg}>
          Exportar SVG
        </button>
        <button type="button" className="secondary-button" onClick={onExportJson}>
          Exportar JSON
        </button>
      </div>
    </section>
  );
};

export default Toolbar;
