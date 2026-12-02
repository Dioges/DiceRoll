# DiceRoll 🎲

Rolador de dados de RPG — d4, d6, d8, d10, d12, d20 e d100 — responsivo, funciona em qualquer dispositivo e pode ser instalado como app (PWA) e usado offline.

## Funcionalidades

- Escolha do tipo de dado com ícones visuais de cada formato
- Quantidade de dados (1–30) e modificador (−50 a +50); segure o botão +/− para mudar rápido
- Animação de rolagem, destaque do valor máximo (verde) e mínimo (vermelho)
- Crítico / falha crítica ao rolar um único d20
- Tabela de resultados com o valor de cada dado, maior, menor e soma
  - Com modificador, mostra as linhas **Dado** e **Dado + Modificador** (o modificador é aplicado a cada dado)
  - A tabela se ajusta à quantidade de dados sem quebrar o layout
- Botão para copiar os valores dos dados (separados por espaço) para a área de transferência
- Histórico das últimas 30 rolagens salvo no navegador
- Atalho: **Espaço** rola os dados; setas trocam o tipo de dado
- Aleatoriedade via `crypto.getRandomValues` (sem viés)

## Rodar localmente

É um site estático, sem build. Sirva a pasta com qualquer servidor:

```bash
npx serve .
# ou
python -m http.server 8000
```

## Estrutura

| Arquivo | Função |
| --- | --- |
| `index.html` | Página do app |
| `styles.css` | Estilos |
| `app.js` | Lógica de rolagem, tabela de resultados e histórico |
| `sw.js` | Service worker (cache para uso offline) |
| `manifest.webmanifest` | Manifesto do PWA |
| `vercel.json` | Cabeçalhos de cache para hospedagem |
