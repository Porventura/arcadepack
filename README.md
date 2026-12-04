# Jogos Arcade

Coleção modular de mini-jogos web (PT / EN), feita em **TypeScript + Vite** e pronta para publicar diretamente no **GitHub Pages**.

## Jogos no Pacote
- **Pirilampo — Zaragata no Prado** *(Disponível)*: Shoot 'em up horizontal cartoon com 3 níveis, 13 inimigos, 3 bosses, dificuldades, combos, melhorias entre níveis e comando (gamepad).
- **Rebenta-Bolhas / Bubble Shooter** *(Disponível)*: Puzzle de bolhas com grelha hexagonal, mira com ricochete, troca de bolha, bolhas especiais (Bomba & Arco-Íris), modos Clássico e 8 Níveis.
- **Sueca** *(Disponível)*: Jogo de cartas tradicional português 2v2 com baralho de 40 cartas, trunfo, assistir ao naipe, Capote/Bandeira, Última Vaza, dicas opcionais e IA.

## Correr localmente
```bash
npm install
npm run dev
```

## Publicar no GitHub Pages
1. Faz `git push` para o branch `main` do teu repositório no GitHub.
2. No repositório, vai a **Settings → Pages → Build and deployment → Source** e escolhe **GitHub Actions**.
3. O workflow em `.github/workflows/deploy.yml` faz build e publica automaticamente a cada push!

## Adicionar um novo jogo
1. Cria uma pasta em `src/games/<id-do-jogo>/` com um `index.ts` que exporta `mount(container, ctx) => unmount`.
2. Regista o jogo em `src/hub/registry.ts` com `load: () => import('../games/<id-do-jogo>')`.
