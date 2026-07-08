import defaultBcMapJson from "../data/default-bc-map.json";
import type { BCMap } from "../types";
import { buildLinks, buildNodes, getNeighbors } from "./graph";

const bcMap = defaultBcMapJson as BCMap;

describe("graph utils", () => {
  it("buildNodes cria um nó por capability", () => {
    const nodes = buildNodes(bcMap);

    expect(nodes).toHaveLength(55);
    expect(nodes.find((node) => node.id === "BC-07.3")).toMatchObject({
      id: "BC-07.3",
      domain: "BC-07",
      name: "Segurança, Identidade e Controle de Acesso"
    });
  });

  it("buildLinks cria uma aresta por dependência válida", () => {
    const links = buildLinks(bcMap);
    const totalDependencies = bcMap.capability_model.domains.reduce(
      (accumulator, domain) =>
        accumulator +
        domain.capabilities.reduce(
          (capabilityAccumulator, capability) =>
            capabilityAccumulator + capability.dependencies.length,
          0
        ),
      0
    );

    expect(links).toHaveLength(totalDependencies);
    expect(links).toContainEqual(
      expect.objectContaining({
        sourceId: "BC-01.1",
        targetId: "BC-06.1"
      })
    );
  });

  it("getNeighbors retorna dependências de entrada e saída", () => {
    const links = buildLinks(bcMap);
    const neighbors = getNeighbors("BC-07.3", links);

    expect(neighbors.outgoing).toEqual([]);
    expect(neighbors.incoming).toEqual(
      expect.arrayContaining(["BC-01.1", "BC-01.2", "BC-02.1", "BC-07.1"])
    );
  });
});
