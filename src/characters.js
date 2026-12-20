export const CHARACTERS=[['Homem de Ferro','Vingadores',0xb52b35,0xe6b84e,100,1],['Bill Raio Beta','Heróis Cósmicos',0x202a3b,0xd7b44e,145,1.25],['Thor','Vingadores',0x315b9b,0xc7d5e8,125,1.2],['Hulk','Vingadores',0x45934b,0x463b6d,160,1.35],['Capitão América','Vingadores',0x244f9b,0xc9d9e8,120,1],['Viúva Negra','Vingadores',0x242631,0xb53b42,95,.95],['Hawkeye','Vingadores',0x49345f,0x8c9bc0,95,1],['Wolverine','X-Men',0xd5a92d,0x243b73,135,1.2],['Noturno','X-Men',0x3158a0,0x9b68c8,100,1],['Tempestade','X-Men',0xd6dce8,0x4a7dbb,100,1.05],['Iceman','X-Men',0x9ce4f2,0x4d9ecb,110,1],['Jean Grey','X-Men',0xb84342,0xd5a64b,100,1.1],['Tocha Humana','Quarteto Fantástico',0xd94c24,0xffb347,100,1.1],['Senhor Fantástico','Quarteto Fantástico',0x315aa5,0xb8cce9,115,1],['Coisa','Quarteto Fantástico',0xc16d3e,0x8f989e,155,1.3],['Mulher Invisível','Quarteto Fantástico',0x4b79bf,0xd6e8ff,105,1],['Motoqueiro Fantasma','Outros',0x25252a,0xff6a20,130,1.2],['Doutor Estranho','Outros',0x9b332d,0xd5a54a,105,1.1],['Homem-Aranha','Outros',0xc32c35,0x244c8e,100,1.05],['Super-Skrull','Skrulls',0x397d58,0x9b4bb2,160,1.3],['Rainha Veranke','Skrulls',0x47734b,0x9b4c9b,145,1.2],['Loki','Vilões',0x39704c,0xb89b45,115,1.05],['Venom','Vilões',0x171a24,0x9cb5c8,150,1.25],['Magneto','Vilões',0x68417d,0xc6b6d8,120,1.15],['Doutor Destino','Vilões',0x45664d,0x9aabb0,140,1.2],['Pantera Negra','Vingadores',0x171b26,0x9ba8b8,115,1.1],['Capitã Marvel','Heróis Cósmicos',0x234a9a,0xe4b94d,125,1.2],['Deadpool','Anti-heróis',0x9f202b,0x171a22,110,1.15],['Feiticeira Escarlate','Vingadores',0x842c43,0xd94d62,110,1.2],['Thanos','Vilões',0x65509a,0xd5b65c,180,1.4],['Cavaleiro da Lua','Heróis',0xd1d5d8,0x59616d,115,1.1]].map(([name,team,color,accent,hp,power])=>({name,team,color,accent,hp,power}));

// Modelos 3D escolhidos para o Homem de Ferro e sua armadura especial.
export const SKETCHFAB_MODELS = {
  ironMan: {
    uid: '69dde1ad49e94852984e3d83928efd65',
    title: 'Iron Man',
    url: 'https://sketchfab.com/3d-models/iron-man-69dde1ad49e94852984e3d83928efd65'
  },
  hulkbuster: {
    uid: '1aa0218cd5f94c07ba114ca1d5c34923',
    title: 'Mark XLIV Hulkbuster',
    url: 'https://sketchfab.com/3d-models/mark-xliv-the-hulkbuster-1aa0218cd5f94c07ba114ca1d5c34923'
  }
};
