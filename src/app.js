function _0x1368(_0x2c72aa, _0x38fa17) {
  const _0x2fcf47 = _0x2fcf();
  return (
    (_0x1368 = function (_0x136865, _0x2b8713) {
      _0x136865 = _0x136865 - 0x75;
      let _0x3d479e = _0x2fcf47[_0x136865];
      return _0x3d479e;
    }),
    _0x1368(_0x2c72aa, _0x38fa17)
  );
}
const _0xf425ab = _0x1368;
(function (_0x2c7432, _0x5b16dd) {
  const _0x5bf87b = _0x1368,
    _0x477f9f = _0x2c7432();
  while (!![]) {
    try {
      const _0x554b77 =
        parseInt(_0x5bf87b(0xb3)) / 0x1 +
        -parseInt(_0x5bf87b(0xa3)) / 0x2 +
        -parseInt(_0x5bf87b(0x75)) / 0x3 +
        (-parseInt(_0x5bf87b(0x95)) / 0x4) * (parseInt(_0x5bf87b(0xaa)) / 0x5) +
        (parseInt(_0x5bf87b(0x92)) / 0x6) * (-parseInt(_0x5bf87b(0x8e)) / 0x7) +
        -parseInt(_0x5bf87b(0x87)) / 0x8 +
        parseInt(_0x5bf87b(0x77)) / 0x9;
      if (_0x554b77 === _0x5b16dd) break;
      else _0x477f9f["push"](_0x477f9f["shift"]());
    } catch (_0x24157e) {
      _0x477f9f["push"](_0x477f9f["shift"]());
    }
  }
})(_0x2fcf, 0x46248);
const { readFileSync, appendFileSync, existsSync } = require("fs"),
  os = require("os"),
  { resolve } = require(_0xf425ab(0x99)),
  { randomUUID } = require(_0xf425ab(0xa5)),
  { CWD } = require(_0xf425ab(0x98)),
  chalk = require("chalk"),
  readline = require(_0xf425ab(0xa1)),
  { vice } = require(_0xf425ab(0xad)),
  figlet = require("figlet"),
  tmpdir = os[_0xf425ab(0xaf)]();
function createTmpList(_0x2e5055) {
  const _0xd253ad = _0xf425ab,
    _0x274c14 = resolve(tmpdir, _0xd253ad(0x7d) + randomUUID() + ".txt");
  return (
    appendFileSync(_0x274c14, _0x2e5055[_0xd253ad(0x7b)]("\x0a")),
    _0x274c14
  );
}
let error = 0x0,
  success = 0x0,
  total;
async function start(_0x29c35a = null) {
  const _0x2d97c7 = _0xf425ab;
  if (!_0x29c35a) {
    const _0x144a53 = figlet[_0x2d97c7(0x9c)](_0x2d97c7(0xb1));
    (console[_0x2d97c7(0x9b)](vice(_0x144a53)),
      console["log"](_0x2d97c7(0xab)));
  }
  let _0x2ec6e7 = _0x29c35a
    ? _0x29c35a
    : readline["question"](
        chalk["cyan"](_0x2d97c7(0xa0)) +
          "\x20Digite\x20o\x20nome\x20da\x20db:\x20",
      );
  if (!_0x2ec6e7) {
    (console[_0x2d97c7(0x9b)](
      chalk["red"]("!"),
      "Nome\x20do\x20arquivo\x20inválido\x0a",
    ),
      start());
    return;
  }
  if (_0x2ec6e7[_0x2d97c7(0x82)](".")[_0x2d97c7(0x80)] < 0x2)
    _0x2ec6e7 = _0x2ec6e7 + _0x2d97c7(0xb4);
  if (!existsSync("./" + _0x2ec6e7)) {
    (console[_0x2d97c7(0x9b)](chalk[_0x2d97c7(0x81)]("!"), _0x2d97c7(0x83)),
      start());
    return;
  }
  const _0x1a49de = readFileSync("./" + _0x2ec6e7, _0x2d97c7(0xa7))
    ["split"]("\x0d\x0a")
    [_0x2d97c7(0x84)](Boolean);
  if (_0x1a49de["length"] < 0x1) {
    (console[_0x2d97c7(0x9b)](chalk[_0x2d97c7(0x81)]("!"), _0x2d97c7(0x8b)),
      start());
    return;
  }
  const _0x5c840a = readFileSync(_0x2d97c7(0x9d), "utf-8")
    [_0x2d97c7(0x82)]("\x0d\x0a")
    [_0x2d97c7(0x84)](Boolean)
    [_0x2d97c7(0x96)]((_0xbe4045) => _0xbe4045["split"](";"));
  if (_0x5c840a[_0x2d97c7(0x80)] < 0x1) {
    (console[_0x2d97c7(0x9b)](
      chalk[_0x2d97c7(0x81)]("!"),
      "Lista\x20de\x20SMTP\x20está\x20vazia\x0a",
    ),
      start());
    return;
  }
  total = _0x1a49de[_0x2d97c7(0x80)];
  let _0x23348f = _0x5c840a[_0x2d97c7(0x80)];
  _0x23348f > total && (_0x23348f = total);
  let _0x52a33e = Math[_0x2d97c7(0x88)](total / _0x23348f),
    _0x4ea667 = total % _0x23348f,
    _0x296732 = 0x0,
    _0x36d2f5 = [];
  for (let _0x13aee1 = 0x0; _0x13aee1 < _0x23348f; _0x13aee1++) {
    (_0x36d2f5[_0x2d97c7(0x7a)](
      _0x1a49de[_0x2d97c7(0x89)](_0x296732, _0x296732 + _0x52a33e),
    ),
      (_0x296732 += _0x52a33e));
    if (_0x4ea667 > 0x0 && _0x13aee1 + 0x1 >= _0x23348f)
      for (let _0x26ad8d of _0x1a49de["splice"](
        _0x296732,
        _0x296732 + _0x4ea667,
      )) {
        _0x36d2f5[_0x36d2f5[_0x2d97c7(0x80)] - 0x1][_0x2d97c7(0x7a)](_0x26ad8d);
      }
  }
  (console[_0x2d97c7(0x9b)]("\x0a"),
    console[_0x2d97c7(0x9b)](
      chalk[_0x2d97c7(0x7c)]("->"),
      "RESUMO\x20DE\x20EXECUÇÃO:\x0a",
    ),
    console["log"](chalk[_0x2d97c7(0x8a)]("->"), _0x2d97c7(0x7e), total),
    console[_0x2d97c7(0x9b)](
      chalk[_0x2d97c7(0x8a)]("->"),
      _0x2d97c7(0x8d),
      _0x5c840a[_0x2d97c7(0x80)],
    ),
    console["log"](
      chalk["yellow"]("->"),
      "Lista\x20foi\x20dividida\x20em:",
      _0x23348f,
    ),
    console["log"](
      chalk[_0x2d97c7(0x8a)]("->"),
      _0x2d97c7(0x76),
      _0x52a33e,
      _0x2d97c7(0xa6),
    ),
    console[_0x2d97c7(0x9b)](
      chalk[_0x2d97c7(0x8a)]("->"),
      "Serão\x20abertos",
      _0x23348f,
      _0x2d97c7(0x7f),
    ),
    console[_0x2d97c7(0x9b)](
      chalk[_0x2d97c7(0x8a)]("->"),
      "Inicio\x20da\x20execução:",
      new Date()[_0x2d97c7(0x86)](),
      "\x0a",
    ));
  let _0x25a097 = [];
  for (
    let _0x1b2d29 = 0x0;
    _0x1b2d29 < _0x36d2f5[_0x2d97c7(0x80)];
    _0x1b2d29++
  ) {
    const _0xe4584 = createTmpList(_0x36d2f5[_0x1b2d29]);
    let _0x160d52 = new CWD();
    (_0x160d52[_0x2d97c7(0xa8)](
      _0x2d97c7(0xa2) +
        _0x5c840a[_0x1b2d29][0x0] +
        "\x20" +
        _0x5c840a[_0x1b2d29][0x1] +
        "\x20" +
        _0x5c840a[_0x1b2d29][0x2] +
        "\x20" +
        _0x5c840a[_0x1b2d29][0x3] +
        "\x20" +
        _0xe4584,
    ),
      _0x25a097["push"](_0x160d52),
      console[_0x2d97c7(0x9b)](
        chalk["cyan"](_0x2d97c7(0x9f)),
        _0x2d97c7(0x8c),
        _0x160d52["id"],
        _0x2d97c7(0x97),
      ));
  }
  console[_0x2d97c7(0x9b)]();
  for (let _0x4c60d8 of _0x25a097) {
    (_0x4c60d8["ev"]["on"]("data", (_0x308bce) => {
      const _0x1b5fe6 = _0x2d97c7;
      ((_0x308bce = _0x308bce?.[_0x1b5fe6(0x93)]("\x0d", "")),
        (_0x308bce = _0x308bce?.[_0x1b5fe6(0x93)]("\x0a", "")));
      if (
        _0x308bce?.[_0x1b5fe6(0xb0)](_0x1b5fe6(0xa4)) ||
        _0x308bce?.["includes"](_0x1b5fe6(0x78)) ||
        _0x308bce?.["includes"](_0x1b5fe6(0xac))
      ) {
        (error++,
          console[_0x1b5fe6(0x9b)](chalk[_0x1b5fe6(0x81)]("!"), _0x308bce));
        return;
      }
      if (_0x308bce?.["includes"](_0x1b5fe6(0xb2))) {
        (success++,
          console[_0x1b5fe6(0x9b)](chalk[_0x1b5fe6(0x9a)]("+"), _0x308bce));
        return;
      }
      if (
        _0x308bce?.["includes"]("estamos\x20entrando\x20em\x20um\x20sleep") ||
        _0x308bce?.[_0x1b5fe6(0xb0)](_0x1b5fe6(0x85)) ||
        _0x308bce?.[_0x1b5fe6(0xb0)](_0x1b5fe6(0xa9))
      ) {
        console[_0x1b5fe6(0x9b)](chalk["yellow"](">"), _0x308bce);
        return;
      }
      console[_0x1b5fe6(0x9b)](_0x308bce);
    }),
      _0x4c60d8["ev"]["on"](_0x2d97c7(0x9e), (_0x3f7a74) => {
        const _0x473854 = _0x2d97c7;
        console["log"](
          chalk[_0x473854(0x81)]("!"),
          _0x473854(0x8f) + _0x4c60d8["id"] + "]:",
          _0x3f7a74,
        );
      }),
      _0x4c60d8["ev"]["on"](_0x2d97c7(0x79), (_0x359642) => {
        const _0x48fc22 = _0x2d97c7;
        _0x25a097 = _0x25a097[_0x48fc22(0x84)](
          (_0xe80a7f) => _0xe80a7f["id"] != _0x4c60d8["id"],
        );
      }));
  }
  const _0x361844 = setInterval((_0xfde2a9) => {
    _0x25a097["length"] == 0x0 && (clearInterval(_0x361844), end());
  }, 0x64);
}
function _0x2fcf() {
  const _0x7d783d = [
    "{+}",
    "[*]",
    "readline-sync",
    "node\x20src/work\x20",
    "21884DmjAPR",
    "Não\x20foi\x20possível\x20enviar\x20o\x20email",
    "crypto",
    "por\x20lista",
    "utf-8",
    "exec",
    "Horário\x20de",
    "535pdmpqK",
    "\x20\x20\x20\x20\x20\x20\x20\x20\x20by:\x20R\x20I\x20C\x20K\x20C\x20O\x20O\x20D\x20E\x20R\x20\x20(62)\x209\x2099649\x204518\x20\x0a\x0a",
    "host\x20não\x20autenticada",
    "gradient-string",
    "Fim\x20de\x20execução:",
    "tmpdir",
    "includes",
    "SEND\x20MAILER",
    "Email\x20enviado\x20com\x20sucesso",
    "339383BgSyRo",
    ".txt",
    "1287504HEPZjc",
    "Total\x20de",
    "11759985lbWMNS",
    "obrigatórios\x20para\x20envio",
    "close",
    "push",
    "join",
    "cyan",
    "lista-",
    "Total\x20na\x20lista:",
    "works",
    "length",
    "red",
    "split",
    "Arquivo\x20não\x20encontrado\x0a",
    "filter",
    "Saindo\x20do\x20sleep,\x20próximo\x20sleep",
    "toISOString",
    "4036536gbAMcP",
    "floor",
    "slice",
    "yellow",
    "Lista\x20está\x20vazia\x0a",
    "work",
    "Total\x20de\x20contas\x20SMTP:",
    "28YRiPAs",
    "erro\x20na\x20work\x20[",
    "Total\x20de\x20erro:",
    "exit",
    "167046FttZen",
    "replace",
    "Fim\x20do\x20processo,\x20esse\x20é\x20um\x20resumo\x20rápido:\x0a",
    "11316eXExnj",
    "map",
    "registrado\x20com\x20sucesso",
    "./core/cwd",
    "path",
    "green",
    "log",
    "textSync",
    "./bin/contas",
    "error",
  ];
  _0x2fcf = function () {
    return _0x7d783d;
  };
  return _0x2fcf();
}
function end() {
  const _0x2005cd = _0xf425ab;
  (console[_0x2005cd(0x9b)]("\x0a"),
    console[_0x2005cd(0x9b)](chalk["cyan"]("->"), _0x2005cd(0x94)),
    console[_0x2005cd(0x9b)](
      chalk[_0x2005cd(0x8a)]("->"),
      "Total\x20de\x20sucessos:",
      success,
    ),
    console[_0x2005cd(0x9b)](
      chalk[_0x2005cd(0x8a)]("->"),
      _0x2005cd(0x90),
      error,
    ),
    console[_0x2005cd(0x9b)](
      chalk[_0x2005cd(0x8a)]("->"),
      _0x2005cd(0xae),
      new Date()[_0x2005cd(0x86)](),
    ),
    process[_0x2005cd(0x91)]());
}
start();
