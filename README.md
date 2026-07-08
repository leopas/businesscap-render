# BC Visualizer

Visualizador interativo de business capabilities com React, TypeScript, Vite e D3.

## Comandos

```bash
npm install
npm run dev
npm run build
npm run preview
npm run typecheck
npm run test
```

## Recursos

- Grafo dirigido com `d3.forceSimulation`
- Painel lateral com metadados completos da capability
- Filtros por domínio, status e build-vs-buy
- Busca textual com debounce
- Carga de JSON externo com validação mínima
- Exportação do SVG renderizado e do JSON ativo
- Dark mode via `prefers-color-scheme`

## Dataset padrão

O app embute o dataset padrão em `src/data/default-bc-map.json`, derivado do arquivo de referência `business_capabilities_map_v2_1.json`, permitindo uso offline.
