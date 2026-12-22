Cena "da chapa à bancada" da página inicial. Feita no Blender (pip install bpy), 96 quadros.
1. `quilt.py` faz a chapa grande a partir da foto da pedra (trocar o arquivo aqui para outra pedra).
2. `cena.py q 0:96 32 800` renderiza. 3. `pontos.py` acha a posição das legendas. 4. `pack.py publicar` gera site/img/cena1-*.
Os arquivos ficam guardados no celular por 1 ano: se refizer a cena, mudar `cena1` para `cena2` no nome e na página.
