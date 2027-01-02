# Simulador do bot (equipe, pontos e cobrança)

Roda o `worker/hr-bot.js` de verdade com WhatsApp, IA e banco falsos, e mostra o que o bot responderia.

    node testes/bot/t1.mjs   # Fabrício: corte, pergunta de pontos, "já cortado"
    node testes/bot/t2.mjs   # entregadores: entrega e recebimento
    node testes/bot/t3.mjs   # entrega com foto, dinheiro recebido, valor diferente do combinado
    node testes/bot/t4.mjs   # mensagem repetida não dá ponto 2 vezes; entrega sem entregador cadastrado

Cada linha `→1234:` é uma mensagem enviada (últimos 4 dígitos do número). `4460` = dono.
    node testes/bot/t5.mjs   # vários itens: corte por item, "terminei tudo", instalação em dupla, pagou só uma parte
    node testes/bot/t7.mjs   # totem do balcão: página, conversa, pedido de orçamento, atendente, link do dono
    node testes/bot/t8.mjs   # parear o tablet do balcão (código no tablet, "parear X" no WhatsApp)
    node testes/bot/t9.mjs   # pontos em dobro: dono repete o que o funcionário já registrou
    node testes/bot/t10.mjs  # PDF do saldo/extrato do cliente feito pelo bot (salva em /tmp/extrato.pdf)
- t11: peça/pedra × pedido, nome de cliente inválido, pontos por pergunta. t12: correção do Cássio (v323).
- t13: corrigir pagamento já no app (v324).
- falas/: bateria de ~120 falas reais do dono e da equipe (node falas/rodar.mjs → falas/resultado.txt mostra quem respondeu: comando fixo ou IA). v325.
- falas/fotos.mjs: fotos da equipe (com e sem legenda, etapa já feita, foto no pedido errado, entregador) → falas/fotos.txt. v326.
- falas/func2.txt: 2ª bateria da equipe (RH, máquina/material, recado de cliente, medidas/ficha/prazo). Rodar: SOF=1 FUNC=./func2.txt OUT=./resultado2.txt node falas/rodar.mjs. v327.
- t15: diário de erros (helena_falhas) e 'erros da helena'. v329.
- t16: casos reais do Fabrício 23–24/11 (balcão Ubatuba, 'cozinha do preto' = área gourmet do Cássio, 'já cortado' com corte pela metade). v330.
- t17: recado guardado não engole a foto; acabador com 'finalizadas' registra direto. v331.
- t18: Gibson real — 'Finalizando o serviço de poliano' (foto) dá baixa; 'Ok' sem 'não entendi'. v332.
- t19: foto inteligente (IA escolhe serviço+etapa pela foto; 'não, é do Cássio' desfaz). v334.
- falas/fotos_reais.mjs: 29 fotos REAIS da equipe (legendas de 19–24/11, números de telefone trocados por falsos) com o cliente e a etapa esperados → ACERTOS x/29. v335: 29/29.
- t20: álbum sem ação dupla, 'finalizado' sem cliente vai para o serviço começado, acabador 'finalizado', 'polido', 'saindo pra entrega', 'terminei' com uma tarefa, sem serviço → pergunta. v336.
- t21: tela Fotos da equipe (decisão gravada, dono corrige/desfaz, IA aprende) com D1 de verdade (d1sqlite.mjs, SQLite do Node). v337.
- t44: "chamar clientes" (lista dos orçamentos aguardando, tirar, condição, envio só com toque, sem dobro, túmulo com outro tom). v636.
- t45: respostas da Helena depois da proposta (sim, pensar, caro, desconto, data, pagamento, prazo, mudança, PDF, garantia, golpe, não; dia ocupado, fora do prazo, dono confirma). v637.
- t46: auditoria (não repete fala nem pergunta, "ok/sim/não" só valem para a última pergunta, pede só o que falta, orientação da IA, Pix do valor antigo não sai). v638.
- t47: áudio, "Agora não" + motivo, "oi" no meio da proposta, mensagens seguidas e Pix da entrada com banco de verdade. v641.
- t48: contraproposta com botões (aceitar, manter, eu falo) e "resultado das propostas". v642.
- t49: pró-labore com limite ("meu limite 900", "posso gastar 200?", "foi pessoal"), gasto pessoal no extrato do Mercado Pago, correção pelo botão e virada de período. v643.
- t50: Asaas com servidor de mentira: carnê que parou no meio, aviso perdido, fila parada, estorno, lembrete não entregue, transferência para o Mercado Pago. HRBOT=caminho roda em outra versão. v644.
- t51: multa e juros: data mudada em boleto atrasado, boleto sem a regra, pagou atrasado sem encargos, fim de semana e feriado. v645.
- t52: asaas conferir com prova real do Pix (quanto cobra depois do prazo), taxa não informada, cobrança criada no painel do Asaas. v646.
- t53: taxas do Pix e dos boletos embutidas no 50% + boleto. v647.
- t54: conversas de fechamento repetidas do começo ao fim (dados inventados): endereço sem rua, CEP pela cidade e por áudio, resumo do contrato, aviso só 1 vez por dia. v648.
- t55: o que o cliente fala no meio do fechamento (oi, desistiu, vou pensar, corrigir cadastro, concordo escrito, boleto recusado, lembretes). v649.
- t56: quem já comprou (oi, problema com foto, cancelar, mudar dia/endereço) e dono na conversa. v650.
- t64: preço na hora sem IA ("178x14,5 peitoril preto são gabriel") e nova tentativa quando o tempo acaba (o aviso "dando mais trabalho" não dá baixa; não repete o que já lançou). v657.
- t65: dois aparelhos no mesmo pedido: só um monta, a desistência do outro não vira "não consegui" e, se o primeiro fechar no meio, o outro assume. v658.
- t66: "à vista" no PDF só quando o dono falou (não quando a IA supôs). v659.
- t67: orçamento completo sem IA (a frase inteira ou em partes), "à vista" depois, refazer o mesmo PDF, feriado, dois clientes com a mesma pedra. v660.
- t68: botões Gerar PDF, Ficha técnica e Mais uma pedra no valor (novo e de orçamento que já existe). v661.
- t69: medida falada por extenso, PDF do dono sem espera de 90 s, botões no pedido registrado. v662.
- t70: não fica muda ("Avista"), não registra em dobro, o app termina o que o servidor cortou. v663.
- t71: orçamento mandado pelo app: a atendente recebe o preço à vista e o parcelado, não soma desconto e respeita o "à vista" escondido. v664.
- t81: Mercado Pago × finanças do app: não repete o que está no app, Pix direto na hora, taxa como gasto. v672.
- t82: saldo acertado no app vale mais que a estimativa do Mercado Pago; relatório que não chega (cobre o período, pede com período diferente, conta o motivo). v673.
- t83: conferir o Mercado Pago em grupo (usa sqlite de verdade no lugar do D1): vários de uma vez, "já está no app" sem lançar de novo, pendência com mais de 10 dias. v674.
