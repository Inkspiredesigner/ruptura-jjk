# Ruptura: arena amaldiçoada
Rodar (VS Code, Node 20+): `npm install`, `npm run dev`, abrir o endereço mostrado. Testes: `npm test`.
Modelos: troque `public/models/characters/lutador1/model.glb` (e lutador2). Escala, rotação e nomes de clipes em `src/characters.js`.
Animação esquelética exige GLB com rig Mixamo ou clipes próprios; os GLB atuais não têm rig. Se o modelo olhar para trás, use `rotY:Math.PI`.
Render: New > Static Site; Build `npm install && npm run build`; Publish `dist`. Vercel: preset Vite.
Publicar modelos ou animações de terceiros exige ter os direitos.

## Multiplayer online
Local: `npm run server` em um terminal e `npm run dev` em outro (duas abas ou dois PCs).
Render (um só serviço, tipo **Web Service**): Build `npm install && npm run build`, Start `npm start`. O jogo e o servidor ficam no mesmo endereço; nada mais a configurar.
Se o site continuar separado (Static Site), defina nele `VITE_SERVER_URL=wss://SEU-SERVICO.onrender.com/ws` e gere o build de novo.
As salas ficam na memória: use uma única instância.
