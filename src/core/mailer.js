function _0x33d2() {
  const _0x58fae9 = [
    "replace",
    "port",
    "reject",
    "Email\x20enviado\x20com\x20sucesso,\x20mas\x20com\x20envio\x20pendente:",
    "5624325fWoBaO",
    "email",
    "../util/format",
    "pass",
    "65601UAFUGY",
    "3294389edswbP",
    "2007HcZjwg",
    "secure",
    "Mailer",
    "envio\x20pendente",
    "\x1b[31m",
    "log",
    "length",
    "message",
    "host",
    "createTransport",
    "transporter",
    "1505614WxDeqF",
    "join",
    "\x22host\x22\x20required\x20in\x20options\x20mailer",
    "1kNwoeV",
    "4071412EfriHT",
    "accountName",
    "erro\x20desconhecido\x20ao\x20enviar\x20email",
    "replyTo",
    "getFirstName",
    "fail",
    "title",
    "match",
    "\x1b[32m",
    "options",
    "Send",
    "split",
    "6ISHyus",
    "TLSv1.2",
    "4997904eYmWHD",
    "envio\x20foi\x20rejeitado",
    "6590KCdbQT",
    "user",
    "parseSubject",
    "includes",
    "pending",
    "name",
  ];
  _0x33d2 = function () {
    return _0x58fae9;
  };
  return _0x33d2();
}
const _0x3f09b8 = _0xb8af;
(function (_0x345c6b, _0x43ca61) {
  const _0x5dcb52 = _0xb8af,
    _0x414c38 = _0x345c6b();
  while (!![]) {
    try {
      const _0x21326a =
        (-parseInt(_0x5dcb52(0x1c0)) / 0x1) *
          (parseInt(_0x5dcb52(0x1bd)) / 0x2) +
        parseInt(_0x5dcb52(0x1df)) / 0x3 +
        -parseInt(_0x5dcb52(0x1c1)) / 0x4 +
        parseInt(_0x5dcb52(0x1db)) / 0x5 +
        (parseInt(_0x5dcb52(0x1cd)) / 0x6) *
          (parseInt(_0x5dcb52(0x1e0)) / 0x7) +
        parseInt(_0x5dcb52(0x1cf)) / 0x8 +
        (parseInt(_0x5dcb52(0x1b2)) / 0x9) * (parseInt(_0x5dcb52(0x1d1)) / 0xa);
      if (_0x21326a === _0x43ca61) break;
      else _0x414c38["push"](_0x414c38["shift"]());
    } catch (_0x11a645) {
      _0x414c38["push"](_0x414c38["shift"]());
    }
  }
})(_0x33d2, 0x96f9a);
const nodemailer = require("nodemailer"),
  { formatMessage } = require(_0x3f09b8(0x1dd));
class Mailer {
  constructor(_0x524504) {
    const _0x20e4d0 = _0x3f09b8;
    if (
      _0x20e4d0(0x1ba) in _0x524504 &&
      "user" in _0x524504 &&
      _0x20e4d0(0x1de) in _0x524504 &&
      "email" in _0x524504
    ) {
      (!_0x524504[_0x20e4d0(0x1d8)] && (_0x524504[_0x20e4d0(0x1d8)] = 0x1d1),
        !_0x524504[_0x20e4d0(0x1c2)] &&
          (_0x524504[_0x20e4d0(0x1c2)] =
            _0x524504[_0x20e4d0(0x1dc)][_0x20e4d0(0x1cc)]("@")[0x0]),
        !_0x524504[_0x20e4d0(0x1c4)] &&
          (_0x524504[_0x20e4d0(0x1c4)] = _0x524504["user"]),
        (this[_0x20e4d0(0x1ca)] = _0x524504));
      let _0x44f61c = {
        host: _0x524504["host"],
        port: _0x524504[_0x20e4d0(0x1d8)],
        auth: { user: _0x524504["user"], pass: _0x524504[_0x20e4d0(0x1de)] },
      };
      (_0x524504["port"] == 0x1d1 &&
        ((_0x44f61c["tls"] = {
          rejectUnauthorized: !![],
          minVersion: _0x20e4d0(0x1ce),
        }),
        (_0x44f61c[_0x20e4d0(0x1b3)] = !![])),
        (this[_0x20e4d0(0x1bc)] = nodemailer[_0x20e4d0(0x1bb)](_0x44f61c)));
    } else throw new Error(_0x20e4d0(0x1bf));
  }
  async [_0x3f09b8(0x1cb)](_0x36d78b, _0x24fade) {
    const _0x5a9636 = _0x3f09b8;
    if (!_0x36d78b)
      return {
        status: "error",
        message: "destinatario\x20não\x20foi\x20encontrado",
      };
    const _0x9ec623 = formatMessage(_0x24fade),
      _0x268b60 = this["getFromWithName"]();
    _0x24fade[_0x5a9636(0x1c7)][_0x5a9636(0x1c8)](
      /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/gi,
    ) &&
      (_0x24fade["title"] = this[_0x5a9636(0x1d3)](
        _0x24fade[_0x5a9636(0x1c7)],
        _0x24fade[_0x5a9636(0x1d6)],
      ));
    const _0x5d51ac = {
      from: _0x268b60,
      to: _0x36d78b,
      subject: _0x24fade[_0x5a9636(0x1c7)],
      html: _0x9ec623,
      envelope: { from: _0x268b60, to: _0x36d78b },
      replyTo: this[_0x5a9636(0x1ca)][_0x5a9636(0x1c4)],
    };
    try {
      var {
        rejected: _0x4a86ad,
        pending: _0x147472,
        messageId: _0x1ae730,
      } = await this["transporter"]["sendMail"](_0x5d51ac);
      if (_0x4a86ad?.[_0x5a9636(0x1b8)] > 0x0)
        return (
          console["log"](
            _0x5a9636(0x1b6),
            "Não\x20foi\x20possível\x20enviar\x20o\x20email:",
            _0x36d78b,
          ),
          { status: _0x5a9636(0x1d9), message: _0x5a9636(0x1d0) }
        );
      if (_0x147472?.[_0x5a9636(0x1b8)] > 0x0)
        return (
          console[_0x5a9636(0x1b7)](
            "\x1b[33m",
            _0x5a9636(0x1da),
            _0x147472[_0x5a9636(0x1be)](",\x20"),
          ),
          { status: _0x5a9636(0x1d5), message: _0x5a9636(0x1b5) }
        );
      return (
        console[_0x5a9636(0x1b7)](
          _0x5a9636(0x1c9),
          "Email\x20enviado\x20com\x20sucesso\x20para:",
          _0x36d78b,
        ),
        {
          status: "success",
          message: "email\x20enviado\x20com\x20sucesso",
          messageId: _0x1ae730,
        }
      );
    } catch (_0x4357a6) {
      if (
        _0x4357a6[_0x5a9636(0x1b9)]["includes"](
          "554\x205.2.2\x20Mailbox\x20full",
        )
      )
        return (
          console[_0x5a9636(0x1b7)](
            "\x1b[33m\x20caixa\x20de\x20correio\x20do\x20destinatário\x20está\x20cheia.\x1b[0m",
          ),
          {
            status: _0x5a9636(0x1c6),
            message:
              "caixa\x20de\x20correio\x20do\x20destinatário\x20está\x20cheia",
          }
        );
      return {
        status: _0x5a9636(0x1c6),
        message: _0x4357a6?.[_0x5a9636(0x1b9)] || _0x5a9636(0x1c3),
      };
    }
  }
  ["getFromWithName"]() {
    const _0x45ae03 = _0x3f09b8,
      _0x3c9900 =
        this[_0x45ae03(0x1ca)][_0x45ae03(0x1d2)][_0x45ae03(0x1d4)]("@") &&
        this[_0x45ae03(0x1ca)][_0x45ae03(0x1d2)]["includes"](".")
          ? this[_0x45ae03(0x1ca)][_0x45ae03(0x1d2)]
          : this[_0x45ae03(0x1ca)][_0x45ae03(0x1dc)];
    if (!this[_0x45ae03(0x1ca)][_0x45ae03(0x1c2)]) return _0x3c9900;
    return this["options"][_0x45ae03(0x1c2)] + "\x20<" + _0x3c9900 + ">";
  }
  ["parseSubject"](_0x3e7912, _0x137526) {
    const _0x336ec6 = _0x3f09b8;
    return _0x3e7912[_0x336ec6(0x1d7)](/\{\{\s*(name)\s*\}\}/gi, _0x137526);
  }
  [_0x3f09b8(0x1c5)](_0x5936d2) {
    const _0x249241 = _0x3f09b8;
    let _0x2d286d = _0x5936d2?.[_0x249241(0x1cc)]("\x20")[0x0];
    return (
      (_0x2d286d = _0x2d286d["toLowerCase"]()),
      (_0x2d286d = _0x2d286d[_0x249241(0x1cc)]("")),
      (_0x2d286d[0x0] = _0x2d286d[0x0]["toUpperCase"]()),
      _0x2d286d[_0x249241(0x1be)]("")
    );
  }
}
function _0xb8af(_0xd7aca6, _0x100a94) {
  const _0x33d243 = _0x33d2();
  return (
    (_0xb8af = function (_0xb8af1, _0xe7caa3) {
      _0xb8af1 = _0xb8af1 - 0x1b2;
      let _0x14d1a7 = _0x33d243[_0xb8af1];
      return _0x14d1a7;
    }),
    _0xb8af(_0xd7aca6, _0x100a94)
  );
}
exports[_0x3f09b8(0x1b4)] = Mailer;
