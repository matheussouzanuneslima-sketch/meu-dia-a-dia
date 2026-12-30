# Meu Dia

App pessoal para organizar a vida num lugar só: presença no trabalho e agenda, hábitos, finanças, metas, estudos, treinos, leitura, filmes, lugares, diário, anotações, remédios, datas e um jardim que cresce com os hábitos. Tem também jogos para jogar sozinho ou com amigos.

Funciona no navegador e pode ser instalado como app no celular (PWA). Os dados ficam no aparelho e na nuvem (Firebase), e o app abre mesmo sem internet.

## Pastas

| Pasta | O que tem |
|---|---|
| `meu-dia-a-dia-app/` | O app: `index.html`, `app.js`, `app.css`, `sw.js` (abre sem internet), `manifest.webmanifest` (instalação) e os módulos 3D (`jardim3d.js`, `ilhas3d.js`, `xadrez3d.js`), carregados só quando abrem |
| `testes/` | Checagens automáticas antes de publicar (telas, abertura, toques, formulários e jogos) |
| `.github/workflows/` | Os testes rodam no GitHub a cada envio |

O app Android (Capacitor, com o widget de humor) fica na branch `claude/app-android`, na pasta `android-app/`. Ele abre o mesmo site, então o que é publicado aqui aparece no Android sem precisar de APK novo.

## Testar

Precisa de Node e Python 3 (o Playwright com o Chromium faz os testes de tela).

```bash
./testes/rodar.sh            # rápido, cerca de 1 minuto
./testes/rodar.sh completo   # tudo, inclusive texto grande e jogos
npx @biomejs/biome lint      # revisão do código
```

## Publicar

O GitHub Pages publica a branch `main`. O código é editado em `app.js` e `app.css`; o app carrega as versões compactadas, geradas por:

```bash
./compactar.sh   # gera app.min.js e app.min.css (o teste avisa se ficarem desatualizadas)
```

Antes de enviar, sobe a versão nos três lugares (o teste confere se estão iguais):

- `meu-dia-a-dia-app/app.js`: `APP_VERSAO`
- `meu-dia-a-dia-app/index.html`: `APP_VERSAO` e o `?v=` do `app.min.js` e do `app.min.css`
- `meu-dia-a-dia-app/sw.js`: `VERSAO` e `APP`

Quem já tem o app aberto recebe o aviso de versão nova, ou pode usar Ajustes → Atualizar.

## App Android

O GitHub gera o APK a cada envio na branch `claude/app-android` e deixa para baixar na release **App Android (mais recente)**.
