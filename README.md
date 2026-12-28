# Planta do Crime

Jogo mobile de deducao logica em planta baixa inspirado em *Murdoku*, construido com **HTML/CSS/JavaScript puro** (sem frameworks pesados), visual projetado pelo **Hallmark** (tema **Carnival**, variante `cold-snap`) e empacotamento Android via **Capacitor** + **GitHub Actions**.

## O que o jogo inclui

- **12 casos de campanha** originais e progressivos (de `6x6` iniciante ate `8x8` especialista), apresentando aos poucos conceitos como *junto de*, *canto*, *janela*, *sozinho no ambiente*, *direcoes cardeais* e *diagonal*.
- **Caso Diario** deterministico (o mesmo desafio gerado pela data de hoje para todo jogador, com contador de sequencia).
- **Gerador Procedural** (`6x6`, `7x7` e `8x8`) com **solver CSP** integrado que garante **solucao unica** em todos os enigmas.
- **Controles pensados para uma mao no celular:**
  - Modos `Posicionar`, `Riscar` (X) e `Nota` (rascunho de candidatos).
  - Toggle `Auto-X` (risca automaticamente a linha e a coluna ao posicionar um suspeito).
  - `Desfazer`, `Dica` inteligente (aponta contradicoes ou o proximo passo logico) e `Limpar`.
  - Progresso salvo automaticamente no `localStorage`.

## Regras rapidas

1. Cada linha e cada coluna aceitam exatamente **1 pessoa**. As paredes nao interrompem linhas nem colunas.
2. Todas as pistas sao literalmente verdadeiras.
3. Moveis ocupaveis: piso livre, **poltrona**, **cama**, **sofa** e **tapete**.
4. Moveis bloqueados: **planta**, **mesa**, **estante**, **TV** e **aparelho de som**.
5. *Junto de* significa adjacencia ortogonal (cima, baixo, esquerda ou direita) no mesmo comodo.
6. A **vitima** sempre termina sozinha em um comodo com exatamente **1 outro suspeito**: esse e o(a) assassino(a).

## Rodar localmente (navegador)

Requer Node.js 18+.

```bash
npm run dev
```

Depois abra `http://127.0.0.1:4173` no navegador (ou ative o modo mobile no DevTools).

## Verificar unicidade dos enigmas

```bash
npm run verify
```

O script `scripts/verify-puzzles.mjs` executa o solver CSP em todos os 12 casos da campanha, em casos gerados aleatoriamente (`6x6` e `8x8`) e no Caso do Dia, falhando caso algum tenha `0` ou mais de `1` solucao.

## Publicar no GitHub Pages (jogar direto no navegador)

O workflow `.github/workflows/deploy-pages.yml` publica automaticamente a pasta `www/` no GitHub Pages a cada `push` na branch `main`:

1. No repositório do GitHub, abra **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Após o próximo `push` (ou rodando o workflow manualmente em **Actions → Deploy to GitHub Pages**), seu jogo estará no ar em `https://SEU-USUARIO.github.io/planta-do-crime/`.

## Gerar o APK Android automaticamente no GitHub

Este repositorio ja vem pronto com o workflow `.github/workflows/build-apk.yml`. Voce nao precisa instalar Android Studio nem Java no seu PC:

1. Crie um repositorio vazio no GitHub.
2. Envie o codigo para a branch `main`:
   ```bash
   git remote add origin https://github.com/SEU-USUARIO/planta-do-crime.git
   git push -u origin main
   ```
3. Abra a aba **Actions** no seu repositorio no GitHub.
4. Quando o workflow **Build Android APK** terminar (leva cerca de 3 a 5 minutos), clique na execucao e baixe o arquivo **`planta-do-crime-apk`** em *Artifacts*.
5. Extraia o `planta-do-crime.apk`, transfira para o celular Android e instale (pode ser necessario permitir "Instalar apps desconhecidos").

Para publicar uma versao em **Releases** automaticamente, envie uma tag:

```bash
git tag v1.0.0
git push origin v1.0.0
```

## Estrutura do projeto

```text
planta-do-crime/
├── .github/workflows/build-apk.yml   # Compila e publica o APK na nuvem
├── scripts/
│   ├── dev-server.mjs                # Servidor HTTP local sem dependencias
│   └── verify-puzzles.mjs            # Validador CSP de solucao unica
├── www/
│   ├── index.html
│   ├── styles.css                    # Hallmark Carnival (cold-snap)
│   ├── tokens.css                    # Tokens OKLCH e escala
│   ├── base.css                      # Reset base do Hallmark
│   ├── icon.svg
│   ├── manifest.json
│   └── js/
│       ├── engine.js                 # Solver CSP, dicas e regras
│       ├── campaign.js               # 12 casos originais verificados
│       ├── generator.js              # Gerador procedural e caso diario
│       ├── icons.js                  # Icones SVG compactos
│       ├── storage.js                # Persistencia localStorage
│       └── app.js                    # Interface interativa
├── capacitor.config.json
└── package.json
```
