# DiceRoll 🎲

Rolador de dados de RPG — d4, d6, d8, d10, d12, d20 e d100 — responsivo, funciona em qualquer dispositivo e pode ser instalado como app (PWA) e usado offline.

## Funcionalidades

- Escolha do tipo de dado com ícones visuais de cada formato
- Quantidade de dados (1–30) e modificador (−50 a +50); segure o botão +/− para mudar rápido
- Animação de rolagem, destaque do valor máximo (verde) e mínimo (vermelho)
- Crítico / falha crítica ao rolar um único d20
- Total, soma detalhada, maior e menor valor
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
<<<<<<< HEAD

## Deploy no Vercel

1. Envie o repositório para o GitHub.
2. No Vercel, **Add New → Project**, importe o repositório.
3. Framework Preset: **Other**, sem build command, output directory `.` (padrão).
4. Deploy.

Ou pela CLI: `npx vercel` (e `npx vercel --prod` para produção).

## Analytics

O site usa o [Vercel Web Analytics](https://vercel.com/docs/analytics) via script em `index.html` (`/_vercel/insights/script.js`). Para ativar: painel do Vercel → projeto → aba **Analytics** → **Enable**. Os dados começam a aparecer depois do próximo deploy. Localmente o script dá 404 (a rota só existe no Vercel), o que é esperado.
=======
>>>>>>> 2dfd6ea5a4d1b77df7ed4de9495f988598fb4a04
