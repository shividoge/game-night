/* ================= opening the host link is a new night: this runs before any game reads what was saved ================= */
window.newNight = () => { sessionStorage["party-new"] = 1; sessionStorage["party-view"] = "host"; history.replaceState(null, "", "#host"); location.reload(); };
try {
  const nav = performance.getEntriesByType("navigation")[0]?.type, asked = sessionStorage["party-new"], h = location.hash.slice(1), host = !/\/play\/?$/.test(location.pathname) && (h || sessionStorage["party-view"]) === "host";
  sessionStorage.removeItem("party-new");
  if (host && document.prerendering) document.addEventListener("prerenderingchange", newNight); // Chrome can load a page before it's opened, and that mustn't end a night
  else if (host && (asked || nav === "navigate" && !document.wasDiscarded)) { // a refresh, or a tab Chrome put to sleep, carries on with tonight
    Object.keys(localStorage).filter(k => /-(state|undo)-v\d+$|^btc-ballot-|^(party-ptr|party-pass|gn-room)$/.test(k)).forEach(k => localStorage.removeItem(k)); // what's been played stays, so questions don't repeat
    localStorage["party-night"] = Date.now();
  }
} catch {}
addEventListener("storage", e => { if (e.key === "party-night") location.reload(); }); // windows left open from the last night start clean too
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));

/* A light touch of the time of year, on the TV and phones only. The host page always looks the same. A festival shows for a few days around its date; the rest of the year gets its season.
   Each look: greeting, three colours, the thing that hangs on the string,
   and what moves in the background: snow that piles up, fireworks, clouds of powder, or the same thing drifting down or up. */
(() => {
"use strict";
const LOOKS = {
  winter: ["", ["#1F5F8B", "#BFE3F5", "#FFFFFF"], "flake", "snow"], spring: ["", ["#A02A56", "#FFB7CF", "#F2DF6B"], "flower", "fall"],
  summer: ["", ["#97470F", "#FFC35C", "#FF9B85"], "sun", "rise"], autumn: ["", ["#97470F", "#E98A3A", "#EFCB57"], "leaf", "fall"],
  christmas: ["Merry Christmas", ["#B02A2F", "#5FB57F", "#EFCB57"], "bauble", "snow"], newyear: ["Happy New Year", ["#6343C4", "#EFCB57", "#BBA8FF"], "star", "sky"],
  sankranti: ["Happy Makar Sankranti", ["#B3331D", "#5FD0E3", "#FFC35C"], "kite", "rise"], republic: ["Happy Republic Day", ["#A84300", "#FFA64D", "#5FB57F"], "pennant", "fall"],
  valentine: ["Happy Valentine's Day", ["#A02A56", "#FF8FBB", "#FFFFFF"], "heart", "rise"], holi: ["Happy Holi", ["#A3238E", "#5FD0E3", "#FFC35C"], "splash", "powder"],
  eid: ["Eid Mubarak", ["#126445", "#EFCB57", "#BFE3F5"], "moon", "rise"], july4: ["Happy Fourth of July", ["#2050C8", "#FFFFFF", "#E2686C"], "star", "sky"],
  independence: ["Happy Independence Day", ["#126445", "#FFA64D", "#FFFFFF"], "pennant", "rise"], rakhi: ["Happy Raksha Bandhan", ["#A02A56", "#FFC35C", "#FF8FBB"], "rakhi", "fall"],
  ganesh: ["Happy Ganesh Chaturthi", ["#B3331D", "#FFC35C", "#FF9B4A"], "flower", "fall"], navratri: ["Happy Navratri", ["#6343C4", "#FF8FBB", "#FFC35C"], "sticks", "fall"],
  dussehra: ["Happy Dussehra", ["#A84300", "#FFC35C", "#FF9B4A"], "flower", "fall"], halloween: ["Happy Halloween", ["#6343C4", "#FF9B4A", "#FFC35C"], "pumpkin", "rise"],
  diwali: ["Happy Diwali", ["#A02A56", "#FFC35C", "#FF9B4A"], "diya", "sky"], thanks: ["Happy Thanksgiving", ["#97470F", "#EFCB57", "#E98A3A"], "leaf", "fall"]
};
// [look, days before, days after, dates]. The nearest festival wins when two are close together.
// shortcut: moon-based festivals are listed to 2031, since browsers have no Hindu lunar calendar. Add more years here, or those weeks just show the season.
const FESTIVALS = [
  ["christmas", 24, 2, "12-25"], ["newyear", 4, 2, "01-01"], ["sankranti", 2, 1, "01-14"], ["republic", 2, 0, "01-26"], ["valentine", 4, 0, "02-14"], ["july4", 3, 0, "07-04"], ["independence", 2, 0, "08-15"], ["halloween", 7, 0, "10-31"],
  ["holi", 4, 1, "2027-03-22", "2028-03-11", "2029-03-01", "2030-03-20", "2031-03-09"], ["eid", 2, 2, "2027-03-10", "2028-02-27", "2029-02-15", "2030-02-05", "2031-01-25"],
  ["rakhi", 3, 1, "2027-08-17", "2028-08-05", "2029-08-23", "2030-08-13", "2031-08-02"], ["ganesh", 2, 4, "2027-09-04", "2028-08-23", "2029-09-11", "2030-09-01", "2031-09-20"],
  ["navratri", 9, -1, "2027-10-09", "2028-09-27", "2029-10-16", "2030-10-06", "2031-10-25"], ["dussehra", 0, 1, "2027-10-09", "2028-09-27", "2029-10-16", "2030-10-06", "2031-10-25"],
  ["diwali", 7, 3, "2027-10-29", "2028-10-17", "2029-11-05", "2030-10-26", "2031-11-14"]
];
function seasonFor(d) {
  const y = d.getFullYear(), m = d.getMonth(), today = Date.UTC(y, m, d.getDate()), gap = x => Math.round((today - Date.parse(x)) / 864e5);
  const thanks = `${y}-11-${22 + (11 - new Date(y, 10, 1).getDay()) % 7}`; // the fourth Thursday of November
  let best = null;
  for (const [k, before, after, ...dates] of [...FESTIVALS, ["thanks", 4, 0, thanks]]) for (const x of dates.flatMap(x => x.length === 5 ? [`${y}-${x}`, `${y + 1}-${x}`] : [x])) {
    const g = gap(x); if (g >= -before && g <= after && (!best || Math.abs(g) < best.g)) best = {k, g: Math.abs(g)};
  }
  return best?.k || (m < 2 || m === 11 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn");
}
const around = (n, s) => Array.from({length: n}, (_, i) => `<g transform="rotate(${i * 360 / n} 12 12)">${s}</g>`).join("");
const SHAPES = { // each fits a 24 by 24 box; f is its colour, a the accent
  flake: f => `<g stroke-width="5">${around(6, `<path d="M12 12V2.5M8.8 4.2 12 7.4l3.2-3.2"/>`)}</g><g stroke="${f}" stroke-width="2">${around(6, `<path d="M12 12V2.5M8.8 4.2 12 7.4l3.2-3.2"/>`)}</g>`,
  flower: (f, a) => around(8, `<circle cx="12" cy="5.5" r="3.6" fill="${f}"/>`) + `<circle cx="12" cy="12" r="4" fill="${a}"/>`,
  sun: f => around(8, `<path d="M12 .8v3"/>`) + `<circle cx="12" cy="12" r="6" fill="${f}"/>`,
  leaf: f => `<path d="M12 1C4 6 3 14 12 19c9-5 8-13 0-18Z" fill="${f}"/><path d="M12 7v16M12 12 8.5 9.5M12 15l3.5-3"/>`,
  bauble: (f, a) => `<path d="M9.5 1h5v4h-5z" fill="${a}"/><circle cx="12" cy="13.5" r="8.5" fill="${f}"/><path d="M4 11.5q8 4 16 0M4 15.5q8 4 16 0"/>`,
  star: f => `<path d="m12 1.5 3 7 7.5.6-5.7 5 1.7 7.4L12 17.6 5.5 21.5l1.7-7.4-5.7-5 7.5-.6Z" fill="${f}"/>`,
  kite: (f, a) => `<path d="M12 1 20 9.5 12 19 4 9.5Z" fill="${f}"/><path d="M12 1v18M4 9.5h16"/><path d="m12 19-3 4h6Z" fill="${a}"/>`,
  pennant: f => `<path d="M2 1h20L12 22Z" fill="${f}"/>`,
  heart: f => `<path d="M12 21C3 14 1.5 10 3 6.5 5 2.5 10 3 12 7c2-4 7-4.5 9-.5 1.5 3.5 0 7.5-9 14.5Z" fill="${f}"/>`,
  splash: (f, a) => `<path d="M12 3c3-3 5 2 7.5 2.5S23 9 20.5 12s1.5 5-2 7-4-1-6.5 1.5-4.5-1-7-2S4 14.5 2 12s1-4 2.5-6S9 6 12 3Z" fill="${f}"/><circle cx="10" cy="10" r="2.2" fill="${a}"/><circle cx="15" cy="14" r="1.5" fill="${a}"/>`,
  moon: (f, a) => `<path d="M15 2a10 10 0 1 0 7 14A8.5 8.5 0 0 1 15 2Z" fill="${f}"/><circle cx="18.5" cy="8" r="2" fill="${a}"/>`,
  rakhi: (f, a) => `<path d="M0 12h24" stroke-width="3"/>${around(6, `<circle cx="12" cy="6" r="3.5" fill="${f}"/>`)}<circle cx="12" cy="12" r="4" fill="${a}"/>`,
  sticks: (f, a) => `<g transform="rotate(38 12 12)"><path d="M10 1h4v22h-4z" fill="${f}"/><path d="M10 6h4M10 18h4"/></g><g transform="rotate(-38 12 12)"><path d="M10 1h4v22h-4z" fill="${a}"/><path d="M10 6h4M10 18h4"/></g>`,
  pumpkin: f => `<path d="M12 6V1.5"/><ellipse cx="12" cy="14" rx="10" ry="8.5" fill="${f}"/><path d="M12 5.5c-5 4-5 13 0 17 5-4 5-13 0-17Z"/>`,
  diya: (f, a) => `<path d="M12 1c4 5 3.5 9 0 10.5C8.5 10 8 6 12 1Z" fill="${a}"/><path d="M1.5 11.5h21C21 19 17 21.5 12 21.5S3 19 1.5 11.5Z" fill="${f}"/><path d="M6 16q6 3 12 0"/>`
};
const key = seasonFor(new Date()), [hi, c, shape, mode] = LOOKS[key];
const art = i => `<g fill="none" stroke="#131313" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${SHAPES[shape](c[i % 3], c[(i + 1) % 3])}</g>`;
window.SEASON = {key, hi, confetti: ["#131313", ...c]};
const string = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 32"><path d="${[0, 40, 80].map(x => `M${x} 1.5q20 7 40 0`).join("")}" fill="none" stroke="#131313" stroke-width="1.5"/>${[0, 1, 2].map(i => `<g transform="translate(${8 + i * 40} 5)">${art(i)}</g>`).join("")}</svg>`;
const deco = document.createElement("div"); deco.id = "deco"; deco.setAttribute("aria-hidden", "true"); deco.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(string)}")`; document.body.prepend(deco);

/* The moving background. It sits behind everything and only runs on the waiting screens, never during a game */
const cv = document.createElement("canvas"), cx = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)"), rnd = (a, b) => a + Math.random() * (b - a);
cv.id = "amb"; cv.setAttribute("aria-hidden", "true"); deco.after(cv);
const SHOWN = '#app-hub .scr,#app-hub[data-g=""] .booth,#app-hub:not([data-g]) .booth', pics = [0, 1, 2].map(i => { const im = new Image(); im.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-1 -1 26 26">${art(i)}</svg>`)}`; return im; });
const thin = Array.from({length: 120}, (_, i) => .35 + .1 * Math.sin(i / 9) + .06 * Math.sin(i / 3.7)), pile = [...thin]; // how deep the snow lies, from 0 to 1: at the start, and now
let W = 0, H = 0, k = 1, bits = [], nextBurst = 0, last = 0, on = false, sinking = false;
const deep = () => Math.min(H * .05, 40), born = first => mode === "snow" ? {x: rnd(0, W), y: first ? rnd(0, H) : -8, r: rnd(2, 5.5) * k, v: rnd(24, 54) * k, w: rnd(0, 6)} : {x: rnd(0, W), y: first ? rnd(0, H) : mode === "rise" ? H + 40 : -40, r: rnd(13, 24) * k, v: rnd(12, 26) * k * (mode === "rise" ? -1 : 1), w: rnd(0, 6), i: Math.floor(rnd(0, 3))};
function measure() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; k = Math.max(1, H / 900); if (cv.width !== W * d || cv.height !== H * d) { cv.width = W * d; cv.height = H * d; } cx.setTransform(d, 0, 0, d, 0, 0); }
function burst(t) { const x = rnd(.08, .92) * W, y = rnd(.12, .6) * H, n = mode === "sky" ? 26 : 14, big = rnd(.7, 1.2) * k, col = c[Math.floor(rnd(0, 3))]; for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = (mode === "sky" ? 150 * (i % 2 ? 1 : .6) : rnd(10, 60)) * big; bits.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (mode === "sky" ? 3 : rnd(14, 36)) * big, col: col === "#FFFFFF" ? c[0] : col, at: t}); } nextBurst = t + rnd(3000, 6000); }
function frame(t) {
  if (!on) return; requestAnimationFrame(frame); if (t - last < 30) return; const dt = Math.min(.1, (t - last) / 1000); last = t; cx.clearRect(0, 0, W, H);
  if (mode === "sky" || mode === "powder") {
    if (t > nextBurst) burst(t); const life = mode === "sky" ? 1900 : 3600; bits = bits.filter(b => t - b.at < life);
    for (const b of bits) { const a = 1 - (t - b.at) / life, drag = mode === "sky" ? .975 : .96; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= drag; b.vy = b.vy * drag + (mode === "sky" ? 26 * dt : 0); cx.globalAlpha = a * (mode === "sky" ? .6 : .2); cx.fillStyle = cx.strokeStyle = b.col; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 6.283); cx.fill(); if (mode === "sky") { cx.lineWidth = b.r * .8; cx.beginPath(); cx.moveTo(b.x, b.y); cx.lineTo(b.x - b.vx * .14, b.y - b.vy * .14); cx.stroke(); } }
  } else {
    const n = Math.round(Math.min(mode === "snow" ? 45 : 7, W * H / (mode === "snow" ? 32000 : 150000) + 2)); while (bits.length < n) bits.push(born(true));
    bits = bits.slice(0, n).map(b => { b.y += b.v * dt; b.x += Math.sin(t / 1400 + b.w) * b.r * dt * 3; if (mode !== "snow") return b.y > H + 40 || b.y < -40 ? born() : b;
      const i = Math.floor(b.x / W * pile.length); if (b.y < H - (pile[i] || 0) * deep()) return b; for (let j = -3; j <= 3; j++) if (i + j in pile) pile[i + j] = Math.min(1, pile[i + j] + .04 * (1 - Math.abs(j) / 4)); return born(); });
    for (const b of bits) if (mode === "snow") flake(b); else { cx.save(); cx.globalAlpha = .28; cx.translate(b.x, b.y); cx.rotate(Math.sin(t / 1900 + b.w) * .35); cx.drawImage(pics[b.i], -b.r, -b.r, b.r * 2, b.r * 2); cx.restore(); }
    if (mode === "snow") { // once it's full it sinks away over a few seconds, and starts again
      const over = pile.reduce((n, p, i) => n + p - thin[i], 0) / pile.length; if (over > .55) sinking = true; else if (over < .03) sinking = false;
      if (sinking) pile.forEach((p, i) => pile[i] -= (p - thin[i]) * Math.min(1, dt * .9)); drift();
    }
  }
  cx.globalAlpha = 1;
}
function flake(b) { cx.fillStyle = "#fff"; cx.strokeStyle = "#13131340"; cx.lineWidth = 1; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 6.283); cx.fill(); cx.stroke(); }
function drift() { cx.fillStyle = "#fff"; cx.strokeStyle = "#13131340"; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-4, H + 4); pile.forEach((p, i) => cx.lineTo(i / (pile.length - 1) * W, H - p * deep())); cx.lineTo(W + 4, H + 4); cx.closePath(); cx.fill(); cx.stroke(); }
setInterval(() => {
  const show = !!document.querySelector(SHOWN); cv.hidden = !show; if (!show) return void (on = false); measure();
  if (still.matches) { on = false; cx.clearRect(0, 0, W, H); if (mode === "snow") drift(); return; } // no movement for people who asked for none
  if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); }
}, 400);
})();
/* What's been played is kept twice, in localStorage and in IndexedDB, so a full or damaged localStorage can't bring a question back (clearing the site's data still does). Every game reads and saves its list here. */
window.Played = (() => {
  const mem = {}, unsaved = new Set(), read = k => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : null; } catch { return null; } };
  const get = k => { const v = read(k); return unsaved.has(k) || !v ? [...new Set([...(v || []), ...(mem[k] || [])])] : v; }; // the saved list wins, or a second host tab would forget what this one asked
  const put = (k, list) => { mem[k] = list; try { localStorage.setItem(k, JSON.stringify(list)); unsaved.delete(k); } catch { unsaved.add(k); } };
  const db = new Promise((ok, no) => { const r = indexedDB.open("game-night-played", 1); r.onupgradeneeded = () => r.result.createObjectStore("lists"); r.onsuccess = () => ok(r.result); r.onerror = no; });
  db.then(d => { // on opening, each copy gets whatever only the other one has
    const lists = d.transaction("lists", "readwrite").objectStore("lists"), keys = lists.getAllKeys();
    keys.onsuccess = () => new Set([...keys.result, ...Object.keys(localStorage).filter(k => /^btc-hist-v1$|-used(-v1)?$/.test(k))]).forEach(k => { const r = lists.get(k); r.onsuccess = () => { const here = get(k), all = [...new Set([...(r.result || []), ...here])]; if (all.length > here.length) put(k, all); if (all.length > (r.result || []).length) lists.put(all, k); }; });
  }).catch(e => console.warn("No second copy of what's been played", e));
  return {get, set(k, list) { put(k, list); db.then(d => d.transaction("lists", "readwrite").objectStore("lists").put(list, k)).catch(() => {}); }};
})();
// Saved games only: text fields are escaped when drawn, everything else must never carry markup.
window.scrub = (v, k) => Array.isArray(v) ? v.map(x => scrub(x, k)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([n, x]) => [n, scrub(x, /^(fakes|ans|raw|facts)$/.test(k) ? "text" : n)])) : typeof v === "string" && /[<>&"'`]/.test(v) && !/^(name|members|q|a|ans|o|title|unit|tA|tB|text)$/.test(k) ? 0 : v;
window.LOCAL_TEST = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
window.LL = (() => {
"use strict";
/* ================= constants ================= */
const CATS = {pop:["Pop culture",3],sci:["Science",1.6],geo:["Geography",1.6],his:["History",.7],food:["Food & drink",.55],sport:["Sport",.6],words:["Words",.55],nature:["Nature",.6],arts:["Arts & books",.55],tech:["Tech",.5],misc:["Odds & ends",.55]};
// Each link adds more than the last, so a longer chain always beats banking early.
const LADDERS = {
  forge:{name:"Classic · 9 links",v:[10,30,70,130,220,350,520,730,1000]},
  quick:{name:"Quick · 6 links",v:[5,15,35,65,105,160]},
  long:{name:"Marathon · 10 links",v:[10,30,60,110,180,270,390,550,750,1000]}
};
const FINAL_Q = 5;
const LS_KEY = "btc-state-v1", LS_HIST = "btc-hist-v1", LS_GEN = "btc-gen-v1", LS_UNDO = "btc-undo-v1";
const THEMES = ["90s sitcoms","Pixar films","K-pop","Olympic sports","European capitals","the human body","space exploration","famous paintings","breakfast foods","board games","dog breeds","oceans and seas","Marvel films","2000s pop hits","world currencies","inventions","dinosaurs","Disney villains","national flags","weather","reality TV","video game consoles","famous bridges","musical instruments","Shakespeare","fast food chains","the periodic table","islands","rivers","Greek mythology","Harry Potter","Star Wars","boy bands","the Moon","volcanoes","insects","birds","sharks and whales","football clubs","the NBA","tennis","cartoon characters","sci-fi films","Broadway musicals","social media","famous logos","cars","mountains","deserts","US states","Australian animals","African geography","Asian food","Italian food","cheeses","fruits","spices","Ancient Egypt","Ancient Rome","the Vikings","explorers","kings and queens","chemistry basics","electricity and magnets","plants","rocks and minerals","the solar system","computers","internet slang","idioms","words borrowed from other languages","numbers and maths","holidays around the world","toys","theme parks","famous duos","sitcom catchphrases","animated films","award shows","superheroes","fashion brands","sneakers","Christmas songs","Eurovision","Bollywood","anime","Studio Ghibli","Nintendo","Pokémon","James Bond","the Beatles","hip-hop","rock legends","country music","classical composers","landmarks","skyscrapers","wonders of the world","famous scientists","the deep sea","bones and muscles","coffee and tea","chocolate","pizza","street food","famous ships","trains","planes and airports","rockets","Netflix originals","90s cartoons","Roman numerals","Canada","Japan","Mexico","India","Brazil","the UK","France","emoji","memes","viral moments","game shows","horror films","rom-coms","the Oscars","Super Bowl halftime shows","Taylor Swift","Beyoncé","Olympic history","the human senses","farm animals","pets","flowers"];

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const normKey = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const uid = () => Math.random().toString(36).slice(2, 9);
const now = () => Date.now();
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let toastT;
function toast(msg, ms = 3200) {
  let t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms);
}

/* ================= state ================= */
function freshState(keep) {
  return {
    rev: keep?.rev || 0, phase: "lobby", old: keep?.gid ? {gid: keep.gid, round: keep.round, tm: !!keep.settings?.teams} : keep?.old || null,
    title: (keep?.title && keep.title !== "Break the Chain") ? keep.title : "Loosest Link",
    players: keep?.players?.map(p => ({...p, out: false, outRound: null})) || [],
    settings: keep?.settings || {roundSec: 150, stepSec: 10, minSec: 60, ladder: "forge", unit: "pts", showQ: true, qShow2: true, bonusRound: false, teams: false, tA: "Team Ice", tB: "Team Blaze", teamRounds: 5, teamVote: true, cats: Object.fromEntries(Object.keys(CATS).map(k => [k, true]))},
    round: 0, total: 0, rb: 0, chain: 0, turn: null, q: null, qn: 0,
    timer: {running: false, endsAt: 0, left: 0},
    flash: null, stats: {}, votes: {}, tie: null, elim: null, final: null, winner: null, double: false, roundLog: [], endReason: null, side: null, pots: {a: 0, b: 0},
    series: keep?.series || {games: 0, p: {}}
  };
}
function isTeamId(id) { return id === "ta" || id === "tb"; }
function sane(st) {
  if (!(st && typeof st === "object" && st.phase && Array.isArray(st.players))) return null;
  st = window.scrub(st);
  // Repair saved games from older versions so a missing field can never break drawing.
  const d = freshState();
  if (st.settings && !st.settings.qShow2) st.settings = {...st.settings, showQ: true, qShow2: true}; // before the merge, or the default would mark it done
  st.settings = {...d.settings, ...(st.settings && typeof st.settings === "object" ? st.settings : {})};
  st.settings.cats = {...d.settings.cats, ...(st.settings.cats && typeof st.settings.cats === "object" ? st.settings.cats : {})};
  if (!LADDERS[st.settings.ladder]) st.settings.ladder = "forge";

  st.players = st.players.filter(p => p && typeof p === "object").map(p => ({...p, id: p.id || uid(), name: typeof p.name === "string" ? p.name : "", members: typeof p.members === "string" ? p.members : "", out: !!p.out, team: p.team === "a" || p.team === "b" ? p.team : undefined}));
  if (!st.pots || typeof st.pots !== "object") st.pots = {a: 0, b: 0};
  st.pots = {a: +st.pots.a || 0, b: +st.pots.b || 0};
  if (st.side !== "a" && st.side !== "b") st.side = st.settings.teams && !["lobby", "winner", "final", "finalIntro"].includes(st.phase) ? "a" : null;
  for (const k of ["stats", "votes", "calls"]) if (!st[k] || typeof st[k] !== "object") st[k] = {};
  if (!Array.isArray(st.roundLog)) st.roundLog = [];
  if (!st.timer || typeof st.timer !== "object") st.timer = {running: false, endsAt: 0, left: 0};
  if (!st.series || typeof st.series !== "object") st.series = {games: 0, p: {}};
  if (!st.series.p || typeof st.series.p !== "object") st.series.p = {};
  if (["final", "finalIntro"].includes(st.phase) && !(st.final && Array.isArray(st.final.p) && st.final.p.length === 2 && st.final.p.every(id => Array.isArray(st.final.m?.[id]) && (isTeamId(id) || st.players.some(p => p.id === id))))) st.phase = "lobby";
  if (st.phase === "winner" && !st.players.some(p => p.id === st.winner) && !isTeamId(st.winner)) st.phase = "lobby";
  return st;
}
let S = sane(lsGet(LS_KEY)) || freshState();

const ladder = (st = S) => (LADDERS[st.settings.ladder] || LADDERS.forge).v.map(v => v * (st.double ? 2 : 1));
const fmt = (n, st = S) => { const u = st.settings.unit || ""; const v = Number(n || 0).toLocaleString(); return !u ? v : u.length <= 1 ? u + v : v + " " + u; };
const pById = id => S.players.find(p => p.id === id);
const TM = (st = S) => !!st.settings.teams;
const teamName = t => String((t === "a" ? S.settings.tA : S.settings.tB) || "").trim() || (t === "a" ? "Team Ice" : "Team Blaze");
const pName = id => isTeamId(id) ? teamName(id[1]) : pById(id)?.name || "—";
const active = (st = S) => st.players.filter(p => !p.out && p.name.trim());
const teamLine = (t, st = S) => active(st).filter(p => p.team === t);
const line = (st = S) => TM(st) && st.side ? teamLine(st.side, st) : active(st);
const fPlayer = id => isTeamId(id) ? pById(S.final?.who?.[id]) : pById(id); // who actually plays the 1v1 for this side
const fName = id => fPlayer(id)?.name || pName(id);
const fLead = id => +S.final?.lead?.[id] || 0;
const settled = () => S.settings.teamVote && S.players.some(p => p.out) && teamLine("a").length === 1 && teamLine("b").length === 1;
const lastRound = () => TM() && S.settings.teamRounds > 0 && S.round >= S.settings.teamRounds;
const roundSec = (r = S.round) => Math.max(S.settings.minSec, S.settings.roundSec - S.settings.stepSec * (r - 1));
const stat = (r, id) => (S.stats[r] ||= {}, S.stats[r][id] ||= {c: 0, w: 0, p: 0, b: 0});
const timeLeft = (st = S) => st.timer.running ? Math.max(0, st.timer.endsAt - now()) : st.timer.left;
function ranked(r, ids) {
  const s = id => S.stats[r]?.[id] || {c: 0, w: 0, p: 0, b: 0};
  const strong = [...ids].sort((a, b) => s(b).c - s(a).c || s(b).b - s(a).b || (s(a).w + s(a).p) - (s(b).w + s(b).p));
  const played = ids.filter(id => { const x = s(id); return x.c + x.w + x.p > 0; });
  const weak = [...(played.length ? played : ids)].sort((a, b) => s(a).c - s(b).c || (s(b).w + s(b).p) - (s(a).w + s(a).p) || s(a).b - s(b).b);
  return {strong: strong[0], weak: weak[0], any: played.length > 0};
}

/* ================= questions ================= */
let BUILTIN = [], GENERATED = [], used = new Set(), qLoaded = false;
const allQ = () => BUILTIN.concat(GENERATED);
async function loadQuestions() {
  try {
    const r = await fetch("questions.json"); const rows = await r.json();
    BUILTIN = rows.map(([c, q, a]) => ({id: "b" + hash(normKey(q)), c, q, a}));
  } catch (e) { BUILTIN = []; toast("Couldn't load the built-in questions. Use Get fresh questions to have Claude write some."); }
  qLoaded = true;
}
function enabledCats() { const e = Object.keys(CATS).filter(k => S.settings.cats[k]); return e.length ? e : Object.keys(CATS); }
function unusedCount() { const e = enabledCats(); return allQ().filter(q => !used.has(q.id) && e.includes(q.c)).length; }
function draw() {
  used = new Set(Played.get(LS_HIST));
  const e = enabledCats(); const cur = S.q?.id;
  let avail = allQ().filter(q => !used.has(q.id) && e.includes(q.c) && q.id !== cur);
  if (!avail.length) avail = allQ().filter(q => !used.has(q.id) && q.id !== cur);
  if (!avail.length) {
    const ids = new Set(allQ().map(q => q.id)), old = [...used].filter(id => ids.has(id)); used = new Set(old.slice(Math.ceil(old.length / 2))); /* questions since taken out of the bank don't count */ toast("Every question has now been asked once, so the bank is recycling. Tap Get fresh questions for new ones.", 6000);
    avail = allQ().filter(q => !used.has(q.id) && q.id !== cur);
  }
  if (!avail.length) return {id: "none", c: "misc", q: "No questions loaded. Ask one of your own!", a: "Host decides"};
  const by = {}; avail.forEach(q => (by[q.c] ||= []).push(q));
  const cats = Object.keys(by); const tot = cats.reduce((s, c) => s + (CATS[c]?.[1] || .5), 0);
  let r = Math.random() * tot, pick = cats[0];
  for (const c of cats) { r -= (CATS[c]?.[1] || .5); if (r <= 0) { pick = c; break; } }
  const list = by[pick]; const q = list[Math.floor(Math.random() * list.length)];
  used.add(q.id); saveHistory();
  if (aiOK && avail.length < 80 && autoGenFor !== S.gid) { autoGenFor = S.gid; genQuestions(40, true); } // Claude is asked by itself at most once a game
  return {id: q.id, c: q.c, q: q.q, a: q.a};
}

/* ================= sync ================= */
let curView = ""; // "" while another game is on
const VIEW = () => curView;
let db = null, gameRef = null, histRef = null, genRef = null, sampleApi = null;
let syncState = "local", bc = null, gotRemote = false;
try { bc = new BroadcastChannel("break-the-chain"); } catch {}
function setSync(s) { syncState = s; const el = $("#sync"); if (el) el.outerHTML = syncChip(); }
function syncChip() {
  const m = {live: ["live", "Live sync"], local: ["warn", "Saved in this browser"], wait: ["warn", "Connecting…"], stale: ["warn", "Sync not reachable yet"], err: ["err", "Sync error"], ro: ["err", "Read-only: only the owner can host"]}[syncState] || ["warn", syncState];
  return `<span id="sync" class="chip ${m[0]}"><i></i>${m[1]}</span>`;
}
const clean = o => JSON.parse(JSON.stringify(o));
let writing = false, dirty = false;
async function commit() {
  lsSet(LS_KEY, S); try { bc?.postMessage({t: "state", s: S}); } catch {}
  if (!gameRef) return;
  dirty = true; if (writing) return; writing = true;
  while (dirty) {
    dirty = false;
    try { await gameRef.set(clean(S)); if (syncState !== "live") setSync("live"); }
    catch (e) { setSync(e?.code === "invalid_argument" ? "err" : "ro"); console.warn(e); }
  }
  writing = false;
}
let histT, histWriting = false, histDirty = false;
function saveHistory() {
  Played.set(LS_HIST, [...used]);
  if (!histRef) return; clearTimeout(histT);
  histT = setTimeout(async () => {
    histDirty = true; if (histWriting) return; histWriting = true;
    while (histDirty) { histDirty = false; try { await histRef.set({used: [...used].slice(-20000)}); } catch (e) { console.warn(e); } }
    histWriting = false;
  }, 1500);
}
async function saveGenerated() {
  lsSet(LS_GEN, GENERATED);
  if (genRef) { try { await genRef.set({items: GENERATED.slice(-1800)}); } catch (e) { console.warn(e); } }
}
function adopt(d) {
  if (!(d = sane(d))) return false;
  if (VIEW() === "screen" && d.rev === S.rev && JSON.stringify(d) === JSON.stringify(S)) return false;
  if (VIEW() !== "host" && (d.rev || 0) < (S.rev || 0) && (S.rev || 0) - (d.rev || 0) < 1e6) return false;
  S = d; lsSet(LS_KEY, S); return true;
}
async function connect(view) {
  const api = window.claude?.use ? window.claude : null;
  try { const user = api ? await api.use("user") : null; db = user && await user.isOwner() ? await api.use("db") : null; } catch { db = null; } // shared viewers play in their own browser and never touch the owner's game
  if (view === "host") { try { sampleApi = api ? await api.use("sample") : null; } catch { sampleApi = null; } }
  if (!db) { setSync("local"); return; }
  setSync("wait");
  const live = db.doc("games/live"); histRef = db.doc("meta/history"); genRef = db.doc("bank/generated");
  ballotKeyCur = null; watchBallots();
  const stale = setTimeout(() => { if (!gotRemote) setSync("stale"); }, 10000);
  if (view === "host") {
    try { const h = await histRef.get(); if (h.exists) (h.data().used || []).concat(Played.get(LS_HIST)).forEach(id => used.add(id)); Played.set(LS_HIST, [...used]); } catch {}
    try { const g = await genRef.get(); if (g.exists) mergeGenerated(g.data().items || []); } catch {}
  }
  let first = true;
  live.onSnapshot(snap => {
    if (!snap.metadata?.fromCache) { gotRemote = true; clearTimeout(stale); if (syncState !== "live" && syncState !== "ro") setSync("live"); }
    const raw = snap.data(), d = raw && JSON.parse(JSON.stringify(raw)); // snapshots are frozen; sane() edits what it is given
    if (view === "host") {
      if (first && snap.metadata?.fromCache) return; // never act, or write, on an unconfirmed copy
      gameRef = live;
      if (first) { first = false; if (sane(d) && (d.rev || 0) >= (S.rev || 0)) { adopt(d); render(); } else if (S.rev > 0 || !d) commit(); return; }
      if (sane(d) && (d.rev || 0) > (S.rev || 0) && !snap.metadata?.hasPendingWrites) { adopt(d); render(); }
    } else if (d) { if (adopt(d)) render(); }
  }, err => { clearTimeout(stale); setSync("err"); console.warn(err); });
}
function mergeGenerated(items) {
  const seen = new Set(allQ().map(q => q.id));
  for (const q of items) if (q && q.id && !seen.has(q.id) && q.q && q.a) { GENERATED.push({id: q.id, c: CATS[q.c] ? q.c : "misc", q: String(q.q), a: String(q.a)}); seen.add(q.id); }
}
if (bc) bc.onmessage = ev => { if (VIEW() !== "host" && ev.data?.t === "state") { if (adopt(ev.data.s)) render(); } };
window.addEventListener("storage", e => { if (e.key === LS_KEY && VIEW() !== "host") { const d = lsGet(LS_KEY); if (d && adopt(d)) render(); } });

/* ================= Claude-written questions ================= */
let genBusy = false, aiOK = false, autoGenFor = null;
async function genQuestions(n = 40, quiet = false) {
  if (genBusy) return; if (!sampleApi) { if (!quiet) toast("Claude isn't available in this view, so the built-in bank is all there is."); return; }
  genBusy = true; if (!quiet) render();
  const cats = enabledCats().join(", ");
  const themes = [...THEMES].sort(() => Math.random() - .5).slice(0, 10).join(", ");
  const usedList = allQ().filter(q => used.has(q.id)).slice(-400).map(q => "- " + q.q.slice(0, 90));
  const extra = allQ().filter(q => !used.has(q.id)).sort(() => Math.random() - .5).slice(0, 250).map(q => "- " + q.q.slice(0, 90));
  const prompt = `You write questions for a fast, spoken party quiz. Write ${n} brand-new questions.
Rules:
- One short sentence each, easy for a host to read aloud in under 6 seconds.
- Each answer is 1 to 4 words, unambiguous and definitely correct. No trick questions, no multiple choice.
- Skip facts that change over time (current record holders, latest winners, ages, prices, "currently").
- Mostly easy to medium, like a prime-time TV quiz, with a few harder ones.
- Mix: about 40% pop culture (film, TV, music, celebrities, video games, internet), 20% simple science, 20% geography, 20% everything else (history, food, sport, words, nature, art and books, tech).
- Only use these category codes: ${cats}.
- For variety, take some questions from these themes: ${themes}.
- Do not repeat or reword any question listed below.
Reply with only a JSON array like [{"c":"pop","q":"Which band sang Wonderwall?","a":"Oasis"}]. Codes: pop, sci, geo, his, food, sport, words, nature, arts, tech, misc.

Questions already in the bank:
${usedList.concat(extra).join("\n")}`;
  try {
    const out = await sampleApi.json(prompt, {modelTier: "default"});
    const seenKey = new Set(allQ().map(q => normKey(q.q)));
    let added = 0;
    for (const it of Array.isArray(out) ? out : []) {
      if (!it || typeof it.q !== "string" || typeof it.a !== "string") continue;
      const q = it.q.trim().slice(0, 220), a = it.a.trim().slice(0, 80), k = normKey(q);
      if (q.length < 8 || !a || seenKey.has(k)) continue;
      seenKey.add(k); GENERATED.push({id: "g" + hash(k), c: CATS[it.c] ? it.c : "misc", q, a}); added++;
    }
    aiOK = true; await saveGenerated();
    toast(added ? `Claude added ${added} fresh questions.` : "Claude's batch only had repeats. Try again in a moment.");
  } catch (e) {
    if (e?.code === "not_granted") { sampleApi = null; if (!quiet) toast("Claude wasn't allowed for this page, so only the built-in bank is used."); }
    else if (e?.code === "rate_limited") { if (!quiet) toast("Claude is busy right now. Try again in a minute."); }
    else if (!quiet) toast("Claude's reply couldn't be read. Try again.");
  }
  genBusy = false; if (VIEW() === "host" && S.phase === "lobby") render();
}

/* ================= ballots from the voting booth ================= */
// Ballots live in their own document per game+round, so the booth never writes the main game doc.
const LS_BALLOT = "btc-ballot-";
let ballots = {}, ballotUnsub = null, ballotKeyCur = null;
const ballotKey = () => `${S.gid || "g"}-r${S.round}${TM() && S.side ? S.side : ""}`;
function watchBallots() {
  const v = VIEW(); if (v !== "host" && v !== "booth") return;
  const key = ["vote", "reveal"].includes(S.phase) || (v === "booth" && S.phase === "roundEnd") ? ballotKey() : null;
  const mode = key ? key + (db ? "|db" : "|ls") : null;
  if (mode === ballotKeyCur) return;
  try { ballotUnsub?.(); } catch {} ballotUnsub = null; ballotKeyCur = mode; ballots = {};
  if (!key) return;
  if (db) ballotUnsub = db.doc("ballots/" + key).onSnapshot(snap => { ballots = snap.data()?.b || {}; onBallots(); }, e => console.warn(e));
  else { ballots = lsGet(LS_BALLOT + key) || {}; }
}
window.addEventListener("storage", e => { if (ballotKeyCur && !db && e.key === LS_BALLOT + ballotKey()) { ballots = lsGet(e.key) || {}; onBallots(); } });
function validBallots() { const ids = new Set(line().map(p => p.id)); const out = {}; for (const [v, t] of Object.entries(ballots)) if (ids.has(v) && ids.has(t) && v !== t) out[v] = t; return out; }
function ballotCounts() { const c = {}; for (const t of Object.values(validBallots())) c[t] = (c[t] || 0) + 1; return c; }
function onBallots() {
  const v = VIEW();
  if (v === "host" && S.phase === "vote") { const n = Object.keys(validBallots()).length; if ((S.ballotsIn || 0) !== n) { S.ballotsIn = n; S.rev++; commit(); } }
  if (v === "host" || v === "booth") render();
}
async function writeBallots(next) {
  const key = ballotKey();
  if (!db) { lsSet(LS_BALLOT + key, next); ballots = next; onBallots(); return true; }
  try { await db.doc("ballots/" + key).set({b: next}); return true; } catch (e) { console.warn(e); return false; }
}
async function castBallot(voter, target) {
  const key = ballotKey();
  if (!db) return writeBallots({...(lsGet(LS_BALLOT + key) || {}), [voter]: target});
  const ref = db.doc("ballots/" + key);
  try { await ref.update({b: {[voter]: target}}); return true; }
  catch { try { const cur = await ref.get(); await ref.set({b: {...(cur.exists ? cur.data().b || {} : {}), [voter]: target}}); return true; } catch (e) { console.warn(e); return false; } }
}
/* everyone's own phone (GitHub version): what one player's phone shows, and the vote it sends back */
const phoneSeats = () => S.players.filter(p => p.name.trim()).map(p => ({id: p.id, name: p.name}));
function phoneCard(id) {
  const w = (h, p) => ({t: "wait", h, p}), me = pById(id);
  if (S.phase === "lobby") return TM() ? {t: "team", opts: [["a", teamName("a")], ["b", teamName("b")]], cur: me?.team || null} : w("You're in", "Loosest Link starts soon. Keep this page open.");
  if (S.phase === "winner" && S.winner === (TM() ? "t" + me?.team : id)) return w(TM() ? "Your team won" : "You won", `${TM() ? "Both pots are yours" : "The whole pot is yours"}: ${fmt(S.total)}.`);
  if (["final", "finalIntro"].includes(S.phase)) { const f = S.final, mine = f.p.find(x => fPlayer(x)?.id === id);
    if (mine) return S.phase === "final" && f.turn === mine ? {...w("You're up", "Answer out loud."), buzz: `f${f.m[mine].length}`} : w("You're in the 1v1", `You're up against ${fName(f.p.find(x => x !== mine))} for ${fmt(S.total)}.`);
    if (TM() && me?.team && f.who) return w(`${fName("t" + me.team)} plays for your team`, "No helping. Watch the TV."); }
  if (me?.out) { // still in on the fun: call who goes next
    const mine = S.calls?.[callKey()], n = rightCalls(id), tally = n ? `You've called ${n} right so far.` : "";
    if (S.phase === "vote" && !S.cutN && !mine?.[id]) return {t: "choose", k: "call-" + ballotKey(), h: "You're out. Who goes next?", p: "This isn't a vote. See if you can call it.", opts: line().map((p, i) => [String(i), p.name])};
    if (S.phase === "vote" && mine?.[id]) return w(`You called ${pName(mine[id])}`, "See if the room agrees.");
    if (S.phase === "reveal" && S.elim && mine?.[id]) return w(mine[id] === S.elim ? "You called it" : `You called ${pName(mine[id])}`, tally || "Not this time.");
    return w("You're out", ["final", "finalIntro", "winner"].includes(S.phase) ? tally || "Watch the end on the TV." : tally + " When the next vote opens, call who leaves."); }
  if (S.phase === "round") { const up = S.turn, ids = line().map(p => p.id);
    if (up === id) return {...w("You're up", "Answer out loud. To save the chain, say \"bank\" before the question."), buzz: `up${S.round}-${S.qn}`};
    if (ids[(ids.indexOf(up) + 1) % ids.length] === id) return w("You're next", "Get ready."); }
  if (S.phase !== "vote") return w("Look at the TV", ["final", "finalIntro", "winner"].includes(S.phase) ? "There are no more votes this game." : "Your phone switches to voting by itself.");
  if (!line().some(p => p.id === id)) return w("The other team is voting", "Look at the TV.");
  if (S.cutN) return w("Votes are in", "The host is settling a tie.");
  return {t: "vote", k: ballotKey() + "-" + (S.cutN || 0), team: TM(), p: TM() ? "The last one left plays the other team 1v1 for both pots." : "Only the last two play 1v1 for the pot.", opts: line().filter(p => p.id !== id).map(p => [p.id, p.name]), done: !!validBallots()[id], edit: 1};
}
// Guesses from people already voted out. They're kept by round, and a right one is worked out from who really left, so Undo can't break the count.
const callKey = () => `r${S.round}${TM() && S.side ? S.side : ""}`;
const rightCalls = id => Object.entries(S.calls || {}).filter(([k, by]) => { const p = pById(by?.[id]); return p?.out && p.outRound === parseInt(k.slice(1), 10); }).length;
function phoneUndo(id, k) { // changed their mind before the reveal
  if (VIEW() !== "host" || S.phase !== "vote" || S.cutN || k !== ballotKey() + "-0" || !validBallots()[id]) return;
  const next = {...ballots}; delete next[id]; writeBallots(next);
}
const phonePick = (id, t) => { if (VIEW() === "host" && S.phase === "lobby" && TM() && (t === "a" || t === "b") && pById(id) && pById(id).team !== t) act("pickTeam", id, t); };
function phoneVote(id, m) {
  if (VIEW() === "host" && S.phase === "vote" && !S.cutN && m.k === "call-" + ballotKey() && pById(id)?.out) {
    const t = line()[m.pick], key = callKey(); if (!Number.isInteger(m.pick) || !t || S.calls?.[key]?.[id]) return;
    S.calls = {...S.calls, [key]: {...S.calls?.[key], [id]: t.id}}; S.rev++; return commit(); }
  if (VIEW() !== "host" || S.phase !== "vote" || m.k !== ballotKey() + "-" + (S.cutN || 0) || m.v === id || validBallots()[id]) return;
  const ids = line().map(p => p.id); if (ids.includes(id) && ids.includes(m.v)) castBallot(id, m.v);
}
function phoneAdd(name) {
  while (S.players.length < MIN_ROWS) S.players.push({id: uid(), name: "", members: "", out: false});
  let p = S.players.find(x => !x.name.trim() && document.activeElement?.dataset?.pid !== x.id);
  if (!p) { if (S.players.length >= 30) return null; S.players.push(p = {id: uid(), name: "", members: "", out: false}); }
  p.name = name; S.rev++; commit(); render(); return p.id;
}
// Votes are private, so starting a game removes the last one's ballots (not before, or Undo would lose a vote in progress).
function dropBallots(old) {
  try { Object.keys(localStorage).filter(k => k.startsWith(LS_BALLOT)).forEach(k => localStorage.removeItem(k)); } catch {}
  if (db && old?.gid) for (let r = 1; r <= old.round; r++) for (const t of old.tm ? ["a", "b"] : [""]) db.doc(`ballots/${old.gid}-r${r}${t}`).delete?.()?.catch?.(e => console.warn(e));
}
async function clearBallot(voter) { const next = {...ballots}; delete next[voter]; if (!(await writeBallots(next))) toast("Couldn't clear that ballot. Try again."); else toast(`${pName(voter)} can vote again.`); }

/* ================= host actions ================= */
let undo = Array.isArray(lsGet(LS_UNDO)) ? lsGet(LS_UNDO) : [];
let lastTap = {fn: null, at: 0};
const GUARDED = new Set(["answer", "bank", "finalMark", "reveal", "revealNext", "skipVote", "beginRound", "beginFinal", "nextRound", "toVote", "startGame"]);
function label(fn, args) {
  const who = n => pName(n);
  switch (fn) {
    case "answer": return ({correct: "Correct", wrong: "Wrong", pass: "Pass"}[args[0]]) + " · " + who(S.turn);
    case "finalMark": return (args[0] ? "Correct" : "Wrong") + " · " + fName(S.final?.turn);
    case "setChampion": return "Plays the 1v1 · " + who(args[0]);
    case "bank": return "Bank · " + who(S.turn);
    case "vote": return (args[1] > 0 ? "+1 vote · " : "−1 vote · ") + who(args[0]);
    case "eliminate": return "Out · " + who(args[0]);
    case "finishRound": return args[0] === "time" ? "Time up" : "End round";
    case "skipQ": return "Swap question";
    case "toggleClock": return S.timer.running ? "Pause clock" : "Start clock";
    case "setTurn": return "Turn → " + who(args[0]);
    case "revive": return "Bring back · " + who(args[0]);
    case "remove": return "Remove · " + who(args[0]);
    case "adjBank": return "Round bank " + (args[0] > 0 ? "+" : "") + args[0];
    case "adjPot": return "Pot " + (args[0] > 0 ? "+" : "") + args[0];
    case "adjPotA": case "adjPotB": return teamName(fn.slice(-1).toLowerCase()) + " pot " + (args[0] > 0 ? "+" : "") + args[0];
    case "setTeam": return "Switch team · " + who(args[0]);
    case "pickTeam": return who(args[0]) + " picked " + teamName(args[1]);
    case "setMode": return args[0] ? "Two teams" : "Solo players";
    case "adjClock": return "Clock " + (args[0] > 0 ? "+" : "") + args[0] + "s";
    case "setChain": return "Chain → " + args[0];
    case "restartRound": return "Restart round";
    case "declareWinner": return "Winner · " + who(args[0]);
    case "rename": return "Rename";
    default: return ({startGame: "Start game", beginRound: "Start round", toVote: "Open vote", reveal: "Reveal", nextRound: "Next round", beginFinal: "Start the 1v1", newGame: "New game", backToLobby: "Back to setup", startOver: "Start over", skipVote: "Skip the vote", revealNext: "Reveal next link", teamEnd: "End the game", setTeam: "Switch team", setMode: "Change game mode",  swapFirst: "Swap who goes first", toFinalIntro: "Skip to the 1v1", reopenVote: "Back to the vote", reopenRound: "Reopen round", shufflePlayers: "Shuffle seats", delPlayer: "Remove contestant", movePlayer: "Move contestant"})[fn] || fn;
  }
}
function act(fn, ...args) {
  if (GUARDED.has(fn) && lastTap.fn === fn && now() - lastTap.at < 450) return; // swallow accidental double taps
  lastTap = {fn, at: now()};
  const snap = {t: now(), s: JSON.stringify(S), l: label(fn, args)};
  const rev = S.rev;
  try { A[fn](...args); }
  catch (e) { console.error(e); S = JSON.parse(snap.s); toast("That didn't work, so nothing changed."); render(); return; }
  if (JSON.stringify(S) === snap.s) { render(); return; } // no-op, nothing to undo
  undo.push(snap); if (undo.length > 40) undo.shift(); lsSet(LS_UNDO, undo);
  S.rev = (rev || 0) + 1; commit(); render();
}
function doUndo() {
  const u = undo.pop(); if (!u) return;
  lsSet(LS_UNDO, undo);
  const rev = S.rev; const prev = sane(JSON.parse(u.s)); if (!prev) return;
  S = prev; S.rev = rev + 1;
  if (S.timer.running) { S.timer.left = Math.max(3000, S.timer.endsAt - u.t); S.timer.running = false; toast(`Undid “${u.l}”. The clock is paused; tap it to carry on.`); }
  else toast(`Undid “${u.l}”.`);
  S.flash = null; commit(); render();
}
function flash(k, extra = {}) { S.flash = {k, at: now(), ...extra}; }
function nextTurn() {
  const ids = line().map(p => p.id); if (!ids.length) return;
  const i = ids.indexOf(S.turn); S.turn = ids[(i + 1) % ids.length];
}
function setupRound() {
  const ids = line().map(p => p.id);
  let starter = ids[0];
  if (S.round > 1) { const r = ranked(S.round - 1, ids); if (r.any) starter = r.strong; }
  S.turn = starter; S.chain = 0; S.rb = 0; S.q = null; S.qn = 0;
  const sr = S.stats[S.round] ||= {}; ids.forEach(id => sr[id] = {c: 0, w: 0, p: 0, b: 0});
  S.timer = {running: false, endsAt: 0, left: roundSec() * 1000};
  S.votes = {}; S.tie = null; S.elim = null; S.flash = null; S.endReason = null;
  S.phase = "intro";
}
const nextCuts = owed => Math.max(1, Math.min(1 + owed, line().length - (TM() ? 1 : 2))); // how many a skipped vote can really cost
const skipKey = () => TM() && S.side ? S.side : "x";
function openVote(side) {
  S.side = side || S.side; if (!side && !TM()) S.side = null; S.phase = "vote"; S.votes = {}; S.tally = null; S.ballotsIn = 0; S.tie = null; S.flash = null; S.elim = null; S.skipped = false;
  // A skipped vote is owed: this vote cuts one extra link for each skip, but never below the minimum line.
  S.skip ||= {}; const k = skipKey(), owed = S.skip[k] || 0; S.skip[k] = 0;
  S.need = Math.max(1, Math.min(1 + owed, line().length - (TM() ? 1 : 2))); S.cutN = 0;
}
function unbank(last) { if (last.side) S.pots[last.side] = Math.max(0, S.pots[last.side] - last.rb); else S.total = Math.max(0, S.total - last.rb); }
function recordWin(id) { const se = S.series ||= {games: 0, p: {}}; se.p ||= {}; const r = se.p[id] ||= {w: 0, pot: 0}; r.w++; r.pot += S.total || 0; se.games = (se.games || 0) + 1; }
function unrecordWin(id) { const r = S.series?.p?.[id]; if (!r) return; r.w = Math.max(0, r.w - 1); r.pot = Math.max(0, r.pot - (S.total || 0)); S.series.games = Math.max(0, S.series.games - 1); }
function seriesRows() { const p = S.series?.p || {}; return Object.entries(p).filter(([id, r]) => r?.w && (isTeamId(id) || pById(id))).map(([id, r]) => ({id, name: pName(id), w: r.w, pot: r.pot})).sort((a, b) => b.w - a.w || b.pot - a.pot); }
function seriesTable() {
  const rows = seriesRows(); if (!rows.length) return "";
  return `<table class="ptable"><thead><tr><th>${TM() ? "Team or player" : "Player"}</th><th class="n">Wins</th><th class="n">Pot won</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.name)}</td><td class="n">${r.w}</td><td class="n">${esc(fmt(r.pot))}</td></tr>`).join("")}</tbody></table>`;
}
const A = {
  startGame() {
    S.players = S.players.filter(p => p.name.trim()).map(p => ({...p, name: p.name.trim(), members: (p.members || "").trim(), voted: false, out: false, outRound: null}));
    if (S.players.length < 2) return toast("Add at least two contestants.");
    if (TM()) { S.players.forEach((p, i) => { if (p.team !== "a" && p.team !== "b") p.team = i % 2 ? "b" : "a"; }); if (!teamLine("a").length || !teamLine("b").length) return toast("Each team needs at least one player."); }
    dropBallots(S.old); S.old = null; S.round = 1; S.total = 0; S.pots = {a: 0, b: 0}; S.skip = {}; S.calls = {}; S.need = 1; S.cutN = 0; S.skipped = false; S.stats = {}; S.roundLog = []; S.double = false; S.final = null; S.winner = null; S.gid = uid();
    S.side = TM() ? "a" : null;
    if (!TM() && active().length === 2) S.double = !!S.settings.bonusRound;
    setupRound();
  },
  beginRound() { if (S.phase !== "intro") return; S.phase = "round"; S.timer = {running: true, endsAt: now() + S.timer.left, left: S.timer.left}; S.q = draw(); S.qn = 1; },
  toggleClock() {
    if (S.phase !== "round") return;
    if (S.timer.running) S.timer = {running: false, endsAt: 0, left: Math.max(0, S.timer.endsAt - now())};
    else S.timer = {running: true, endsAt: now() + S.timer.left, left: S.timer.left};
  },
  answer(kind) {
    if (S.phase !== "round") return;
    const L = ladder(), top = L[L.length - 1], who = S.turn, st = stat(S.round, who), qa = S.q;
    const base = {who, ans: qa?.a, q: qa?.q};
    if (kind === "correct") {
      st.c++; S.chain = Math.min(S.chain + 1, L.length);
      flash("correct", {...base, chain: S.chain});
      if (S.chain >= L.length) { const amt = Math.max(0, top - S.rb); S.rb += amt; st.b += amt; S.chain = 0; flash("bank", {...base, amt, prev: L.length, full: true}); return A.finishRound("full"); }
    } else {
      const prev = S.chain; S.chain = 0; if (kind === "pass") st.p++; else st.w++;
      flash(kind, {...base, prev});
    }
    nextTurn(); S.q = draw(); S.qHold = S.q.id; S.qn++;
  },
  bank() {
    if (S.phase !== "round" || !S.chain) return; const L = ladder(), top = L[L.length - 1];
    const amt = Math.min(L[S.chain - 1], top - S.rb); const prev = S.chain;
    S.rb += amt; stat(S.round, S.turn).b += amt; S.chain = 0; flash("bank", {who: S.turn, amt, prev});
    if (S.rb >= top) A.finishRound("full");
  },
  skipQ() { if (S.q) S.q = draw(); },
  finishRound(reason) {
    if (S.phase !== "round") return;
    const lost = S.chain ? ladder()[S.chain - 1] : 0;
    S.timer = {running: false, endsAt: 0, left: reason === "time" ? 0 : timeLeft()};
    if (TM()) S.pots[S.side] += S.rb; else S.total += S.rb;
    S.roundLog.push({round: S.round, rb: S.rb, lost, reason, double: S.double, side: TM() ? S.side : null});
    S.endReason = reason; S.lost = lost; S.chain = 0; S.q = null; S.phase = "roundEnd";
    if (reason !== "full") S.flash = null;
  },
  toVote() {
    if (S.phase !== "roundEnd") return;
    if (TM()) {
      if (S.side === "a") { S.side = "b"; return setupRound(); }
      if (S.settings.teamVote) { if (teamLine("a").length >= 2) return openVote("a"); if (teamLine("b").length >= 2) return openVote("b"); }
      if (settled() || lastRound()) return A.toFinalIntro();
      S.round++; S.side = "a"; return setupRound();
    }
    if (S.double || active().length <= 2) return A.toFinalIntro();
    openVote(null);
  },
  vote(id, d) { S.votes[id] = Math.max(0, (S.votes[id] || 0) + d); S.tie = null; },
  reveal() {
    if (S.phase !== "vote") return;
    const ids = line().map(p => p.id), bc = ballotCounts();
    let tally;
    if (S.cutN > 0 && S.tally) tally = S.tally; // second (or later) link of a double cut: same ballots
    else { tally = {}; ids.forEach(id => tally[id] = (S.votes[id] || 0) + (bc[id] || 0)); }
    const max = Math.max(0, ...ids.map(id => tally[id] || 0));
    if (!max) { if (S.cutN > 0) { S.tie = ids; return; } return toast("No votes yet. Wait for the voting phone, or tap + to add votes."); }
    S.tally = tally;
    const top = ids.filter(id => (tally[id] || 0) === max);
    if (top.length > 1) { S.tie = top; return; }
    A.eliminate(top[0]);
  },
  eliminate(id) { const p = pById(id); if (!p || p.out) return; p.out = p.voted = true; p.outRound = S.round; S.elim = id; S.cutN = (S.cutN || 0) + 1; S.skipped = false; S.tie = null; S.phase = "reveal"; S.flash = {k: "elim", at: now(), who: id}; },
  reopenVote() { const p = pById(S.elim); if (p) { p.out = p.voted = false; p.outRound = null; S.cutN = Math.max(0, (S.cutN || 1) - 1); } if (S.skipped) { S.skip[skipKey()] = Math.max(0, (S.skip[skipKey()] || 0) - (S.need || 1)); S.skipped = false; } S.elim = null; if (!S.cutN) S.tally = null; S.phase = "vote"; S.flash = null; },
  revealNext() { if (S.phase !== "reveal" || (S.cutN || 0) >= (S.need || 1)) return; S.phase = "vote"; S.elim = null; S.flash = null; A.reveal(); },
  skipVote() {
    if (S.phase !== "vote" || S.cutN) return;
    S.skip ||= {}; S.skip[skipKey()] = (S.skip[skipKey()] || 0) + (S.need || 1);
    S.skipped = true; S.elim = null; S.tie = null; S.tally = null; S.phase = "reveal"; S.flash = {k: "skip", at: now()};
  },
  nextRound() {
    if (S.phase !== "reveal") return;
    if (TM()) {
      if (S.side === "a" && S.settings.teamVote && teamLine("b").length >= 2) return openVote("b");
      if (settled() || lastRound()) return A.toFinalIntro();
      S.round++; S.side = "a"; return setupRound();
    }
    const n = active().length;
    if (n <= 1 || (n === 2 && !S.settings.bonusRound)) return A.toFinalIntro();
    S.round++;
    if (n === 2) S.double = true;
    setupRound();
  },
  teamEnd() {
    if (!TM() || ["lobby", "finalIntro", "final", "winner"].includes(S.phase)) return;
    A.toFinalIntro();
  },
  toFinalIntro() {
    if (TM()) {
      const first = S.pots.a >= S.pots.b ? "ta" : "tb", second = first === "ta" ? "tb" : "ta";
      if (S.phase === "round") A.finishRound("manual");
      // Each side sends its last player, or its top scorer if the rounds ran out first. The bigger pot is worth a one-point start.
      const right = id => Object.values(S.stats).reduce((n, r) => n + (r?.[id]?.c || 0), 0), best = t => teamLine(t).map(p => p.id).sort((x, y) => right(y) - right(x))[0];
      S.final = {p: [first, second], m: {[first]: [], [second]: []}, turn: first, sd: false, who: {ta: best("a"), tb: best("b")}, lead: S.pots.a === S.pots.b ? {} : {[first]: 1}};
      S.total = S.pots.a + S.pots.b; S.elim = null; S.side = null; S.phase = "finalIntro"; S.flash = null; S.q = null; S.timer = {running: false, endsAt: 0, left: 0};
      return;
    }
    const ids = active().map(p => p.id);
    if (ids.length < 2) return toast("You need two players left for a 1v1. Bring someone back from the Fix panel.");
    const r = ranked(S.round, ids); const first = r.any && ids.includes(r.strong) ? r.strong : ids[0];
    const second = ids.find(id => id !== first);
    if (ids.length > 2) ids.filter(id => id !== first && id !== second).forEach(id => { const p = pById(id); p.out = true; p.outRound = S.round; });
    S.final = {p: [first, second], m: {[first]: [], [second]: []}, turn: first, sd: false};
    S.double = false; S.phase = "finalIntro"; S.flash = null; S.q = null; S.timer = {running: false, endsAt: 0, left: 0};
  },
  setChampion(id) { const p = pById(id); if (S.phase === "finalIntro" && S.final?.who && p && !p.out && p.team) S.final.who["t" + p.team] = id; },
  swapFirst() { const f = S.final; f.p.reverse(); f.turn = f.p[0]; },
  beginFinal() { if (S.phase !== "finalIntro") return; S.phase = "final"; S.q = draw(); },
  finalMark(ok) {
    if (S.phase !== "final") return;
    const f = S.final, [a, b] = f.p, who = f.turn, qa = S.q;
    f.m[who].push(!!ok); flash(ok ? "correct" : "wrong", {who, ans: qa?.a, q: qa?.q});
    const ca = f.m[a].filter(Boolean).length + fLead(a), cb = f.m[b].filter(Boolean).length + fLead(b), na = f.m[a].length, nb = f.m[b].length;
    let win = null;
    if (!f.sd) {
      if (ca > cb + (FINAL_Q - nb)) win = a; else if (cb > ca + (FINAL_Q - na)) win = b;
      else if (na === FINAL_Q && nb === FINAL_Q && ca === cb) { f.sd = true; toast("All square. Sudden death"); }
    } else if (na === nb && ca !== cb) win = ca > cb ? a : b;
    if (win) { S.winner = win; S.phase = "winner"; S.q = null; S.flash = {k: "win", at: now(), who: win}; recordWin(win); return; }
    f.turn = who === a ? b : a; S.q = draw(); S.qHold = S.q.id;
  },
  newGame(keepPlayers) { const k = freshState(S); if (!keepPlayers) { k.players = []; k.series = {games: 0, p: {}}; } k.rev = S.rev; S = k; },
  resetSeries() { S.series = {games: 0, p: {}}; },
  startOver() { const k = freshState(S); k.series = {games: 0, p: {}}; k.rev = S.rev; S = k; }, // names stay, everything else is cleared
  backToLobby() { const k = freshState(S); k.rev = S.rev; S = k; },
  shufflePlayers() { const named = S.players.filter(p => p.name.trim()).sort(() => Math.random() - .5); S.players = named.concat(S.players.filter(p => !p.name.trim())); },
  delPlayer(id) { S.players = S.players.filter(p => p.id !== id); },
  movePlayer(id, dir) { const i = S.players.findIndex(p => p.id === id), j = i + dir; if (i < 0 || j < 0 || j >= S.players.length) return; [S.players[i], S.players[j]] = [S.players[j], S.players[i]]; },
  /* ---- fixes for host mistakes ---- */
  setTurn(id) { if (S.phase === "final" || S.phase === "finalIntro") { if (S.final?.p.includes(id)) S.final.turn = id; } else if (pById(id) && !pById(id).out) S.turn = id; },
  adjBank(d) { S.rb = Math.max(0, S.rb + d); },
  adjPot(d) { S.total = Math.max(0, S.total + d); },
  setChain(n) { S.chain = Math.max(0, Math.min(n, ladder().length - 1)); S.flash = null; },
  adjClock(sec) {
    if (S.timer.running) S.timer.endsAt = Math.max(now() + 1000, S.timer.endsAt + sec * 1000);
    else S.timer.left = Math.max(0, S.timer.left + sec * 1000);
  },
  revive(id) { const p = pById(id); if (!p) return; p.out = p.voted = false; p.outRound = null; if (S.round) stat(S.round, id); if (S.elim === id && S.phase === "reveal") { S.cutN = Math.max(0, (S.cutN || 0) - 1); if (!S.cutN) S.tally = null; S.elim = null; S.phase = "vote"; } },
  remove(id) { const p = pById(id); if (!p || p.out) return; if (TM() ? teamLine(p.team).length <= 1 : active().length <= 2) return toast(TM() ? "Each team needs at least one player." : "Two players must stay in for the 1v1."); p.out = true; p.outRound = S.round; if (S.turn === id) nextTurn();
    if (S.phase === "vote") { // nobody left to spare: end the vote instead of cutting the last pair
      const spare = line().length - (TM() ? 1 : 2); S.tie = null;
      if (spare <= 0) { S.need = S.cutN || 0; S.skipped = true; S.elim = null; S.phase = "reveal"; S.flash = {k: "skip", at: now()}; }
      else S.need = Math.max(1, Math.min(S.need || 1, (S.cutN || 0) + spare));
    } },
  pickTeam(id, t) { const p = pById(id); if (p && (t === "a" || t === "b")) p.team = t; },
  setTeam(id) { const p = pById(id); if (p) p.team = p.team === "b" ? "a" : "b"; },
  setMode(on) { S.settings.teams = !!on; if (on) S.players.forEach((p, i) => { if (p.team !== "a" && p.team !== "b") p.team = i % 2 ? "b" : "a"; }); },
  adjPotA(d) { S.pots.a = Math.max(0, S.pots.a + d); },
  adjPotB(d) { S.pots.b = Math.max(0, S.pots.b + d); },
  rename(id, name) { const p = pById(id); if (p && name.trim()) p.name = name.trim(); },
  restartRound() { if (!["intro", "round", "roundEnd"].includes(S.phase)) return; if (S.phase === "roundEnd") { const last = S.roundLog.pop(); if (last) unbank(last); } setupRound(); },
  reopenRound() { if (S.phase !== "roundEnd") return; const last = S.roundLog.pop(); if (last) { unbank(last); S.rb = last.rb; } S.phase = "round"; S.timer = {running: false, endsAt: 0, left: Math.max(S.timer.left, 15000)}; S.q = draw(); S.flash = null; },
  declareWinner(id) { if (!pById(id) && !isTeamId(id)) return; if (S.phase === "winner" && S.winner) unrecordWin(S.winner); if (TM() && isTeamId(id)) S.total = S.pots.a + S.pots.b || S.total; S.winner = id; S.phase = "winner"; S.q = null; S.flash = {k: "win", at: now(), who: id}; recordWin(id); }
};

/* ================= views ================= */
const app = $("#app-ll");
function render() {
  const v = VIEW(); if (!v) return;
  watchBallots();
  try { if (v === "host") renderHost(); else if (v === "screen") renderScreen(); else if (v === "booth") renderBooth();  }
  catch (e) {
    console.error(e);
    app.innerHTML = `<div class="host"><div class="panel"><h3>This screen hit a problem</h3>
      <p class="note">Try these in order. The first two don't lose anything.</p>
      <button class="big-cta" data-recover="reload">1. Reload</button>
      <button class="ghost-cta" data-recover="local">2. Clear this device's saved copy and reload</button>
      ${VIEW() === "host" ? `<button class="ghost-cta" data-recover="fresh">3. Start a brand-new game (clears the current one)</button>` : ""}
      <p class="note" style="font-size:12px;opacity:.7">Details for Claude: ${esc(String(e && (e.message || e)).slice(0, 200))} · ${esc(VIEW() || "start")} · ${esc(String(S && S.phase))}</p></div></div>`;
  }
}

const LOGO = `<svg viewBox="0 0 150 80" aria-hidden="true"><path d="M62 16H38a24 24 0 0 0 0 48h24M88 16h24a24 24 0 0 1 0 48H88M56 40h38" fill="none" stroke="#131313" stroke-width="11" stroke-linecap="round"/></svg>`;
const SET = "";
function titleHTML(t) {
  const w = String(!t || t === "Break the Chain" ? "Loosest Link" : t).trim().split(/\s+/);
  const last = w.length > 1 ? w.pop() : null;
  return `<span class="lit-ice">${esc(w.join(" "))}</span>${last ? ` <span class="lit-cyan">${esc(last)}</span>` : ""}`;
}


/* ---------- voting phone (booth) ---------- */
const PASS_MS = 3000;
let boothSel = {voter: null, target: null, done: null, key: null}, casting = false;
function renderBooth() {
  const key = ballotKey() + "|" + S.phase;
  if (boothSel.key !== key) boothSel = {voter: null, target: null, done: null, key};
  const ps = line(), vb = validBallots();
  let body;
  if (S.phase !== "vote") {
    const msg = {lobby: "The game hasn't started yet.", intro: "A round is about to start.", round: "A round is being played right now.", roundEnd: "The round just ended. Voting opens in a moment.", reveal: "The votes are in. Watch the big screen", finalIntro: "It's the 1v1 now, so there are no more votes this game.", final: "It's the 1v1 now, so there are no more votes this game.", winner: "Game over"}[S.phase] || "";
    body = `<div class="panel"><h2>Pass-around phone</h2><p class="note">${msg}</p><p class="note">Keep this page open. It switches to voting by itself when the host opens the vote.</p></div>`;
  } else if (boothSel.done) {
    const more = ps.some(p => !vb[p.id] && p.id !== boothSel.done);
    body = `<div class="panel passing"><h2>${more ? "Pass the phone" : "Hand the phone to the host"}</h2><p class="note">${esc(pName(boothSel.done))}'s vote is saved.</p>${more ? `<b class="passn">${Math.max(1, Math.ceil((boothSel.until - now()) / 1000))}</b>` : ""}</div>`;
  } else if (!boothSel.voter) {
    const left = ps.filter(p => !vb[p.id]);
    body = left.length
      ? `<div class="panel">${TM() && S.side ? `<p class="note">Only <b class="tname-${S.side}">${esc(teamName(S.side))}</b> votes now.</p>` : ""}<h2>Who are you?</h2><p class="note">Tap your own name. ${Object.keys(vb).length} of ${ps.length} have voted.</p><div class="vlist">${ps.map(p => `<button class="vbtn" data-booth="voter" data-id="${esc(p.id)}" ${vb[p.id] ? "disabled" : ""}>${esc(p.name)}${vb[p.id] ? "<small>Already voted</small>" : ""}</button>`).join("")}</div></div>`
      : `<div class="panel" style="text-align:center"><h2>All votes are in</h2><p class="note">Hand the phone back to the host.</p></div>`;
  } else if (!boothSel.target) {
    body = `<div class="panel"><h2>${esc(pName(boothSel.voter))}, who should leave ${TM() ? "your team" : "the line"}?</h2><div class="vlist">${ps.filter(p => p.id !== boothSel.voter).map(p => `<button class="vbtn out" data-booth="target" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join("")}</div><button class="ghost-cta" data-booth="back">That's not me, go back</button></div>`;
  } else {
    body = `<div class="panel" style="text-align:center"><h2>Vote ${esc(pName(boothSel.target))} out?</h2><p class="note">Voting as ${esc(pName(boothSel.voter))}. Once it's cast, it leaves this screen.</p><button class="big-cta" data-booth="confirm" ${casting ? "disabled" : ""}>${casting ? "Saving…" : "Cast my vote"}</button><button class="ghost-cta" data-booth="back">Change my vote</button></div>`;
  }
  app.innerHTML = `<div class="booth"><div class="bhead"><b class="lit-cyan">${esc(S.title || "Loosest Link")}</b>${syncChip()}</div>${body}<p class="note" style="text-align:center">Votes leave this screen once they're cast. Please don't leave this page.</p></div>`;
}
async function boothClick(d) {
  const k = d.booth;
  if (k === "voter") boothSel.voter = d.id;
  else if (k === "target") boothSel.target = d.id;
  else if (k === "back") { if (boothSel.target) boothSel.target = null; else boothSel.voter = null; }
  else if (k === "confirm") {
    if (casting || !boothSel.voter || !boothSel.target) return;
    casting = true; render();
    const v = boothSel.voter, ok = await castBallot(v, boothSel.target);
    casting = false;
    if (ok) {
      const me = Object.assign(boothSel, {done: v, voter: null, target: null, until: now() + PASS_MS}); // 3 seconds to pass it on
      const t = setInterval(() => { if (boothSel !== me || now() >= me.until) { clearInterval(t); if (boothSel === me) Object.assign(me, {done: null, voter: null, target: null}); } if (VIEW() === "booth") render(); }, 250);
    } else toast("Your vote didn't save. Check the connection and try again.");
  }
  render();
}

/* ---------- host ---------- */
let fixOpen = false;
let advOpen = false;
document.addEventListener("toggle", e => { if (e.target.classList?.contains("adv") && VIEW() === "host") advOpen = e.target.open; }, true);
// The one thing the host should do next, in plain words.
function guide() {
  const who = esc(S.phase === "final" ? fName(S.final?.turn) : pName(S.turn)), team = TM() && S.side ? esc(teamName(S.side)) : "";
  const t = {
    lobby: "Type each player's name, one per row, then click <b>Start the game</b> at the bottom of the list.",
    intro: `Tell everyone <b>${who}</b> answers first${team ? ` for ${team}` : ""}. When they're ready, click <b>Start the clock</b>.`,
    round: !S.timer.running ? "The clock is paused. Click the clock at the top to carry on." : S.chain ? `If ${who} says "Bank", click <b>Bank</b> first. Then read the question out loud and click <b>Correct</b> or <b>Wrong</b>.` : `Read the question out loud to <b>${who}</b>, then click <b>Correct</b> or <b>Wrong</b>.`,
    roundEnd: "Read out what was banked, then click the big button.",
    vote: S.tie ? "It's a tie. Ask the strongest player who should go, then click that name." : `${team ? `Ask ${team}` : "Ask everyone"} to vote on ${window.Phones ? "their phones" : "the pass-around phone"}, or click <b>+</b> for each vote you hear. Then click <b>Reveal</b>.`,
    reveal: S.skipped ? "Nobody leaves this time. Click the big button to carry on." : `Say goodbye to <b>${esc(pName(S.elim))}</b>, then click the big button.`,
    finalIntro: "Choose who goes first, then click <b>Start the 1v1</b>.",
    final: `Read the question out loud to <b>${who}</b>, then click <b>Correct</b> or <b>Wrong</b>.`,
    winner: `<b>${esc(pName(S.winner))}</b> won. Play again, or click <b>All games</b> to switch.`
  }[S.phase] || "";
  return `<div class="nowbar" role="status"><span>Do this now</span><p>${t}</p>${S.phase === "lobby" ? How.button("ll") : ""}</div>`;
}
function hostBar() {
  const t = timeLeft();
  const inRound = S.phase === "round";
  const last = undo[undo.length - 1];
  return `<div class="hbar">
    <div class="rd">${S.phase === "final" || S.phase === "finalIntro" ? "The 1v1" : S.phase === "winner" ? "Game over" : "Round " + S.round + (TM() && S.settings.teamRounds ? " of " + S.settings.teamRounds : "")}<small>${TM() && S.side ? `<span class="tname-${S.side}">${esc(teamName(S.side))}</span> · ${line().length} in line` : S.double ? "Double round · links ×2" : active().length + " still in"}</small></div>
    ${inRound ? `<button class="clock ${S.timer.running ? "run" : ""}" id="hclock" data-act="toggleClock" aria-label="Start or pause the clock"><span class="ledwin"><b class="led" id="htime">${mmss(t)}</b></span><span class="st">${S.timer.running ? "Running<br><span class='kbd'>space</span>" : "Paused<br>tap to go"}</span></button>` : ""}
    <div class="stat"><small>Round bank</small><b class="num">${esc(fmt(S.rb))}</b></div>
    ${TM() ? ["a", "b"].map(t => `<div class="stat"><small class="tname-${t}">${esc(teamName(t))}</small><b class="num">${esc(fmt(S.pots[t]))}</b></div>`).join("") : `<div class="stat"><small>Pot</small><b class="num">${esc(fmt(S.total))}</b></div>`}
    <span class="sp"></span><button class="tbtn" data-go="home">All games</button>${syncChip()}<a class="tbtn" href="${Hub.url}#screen" target="_blank" rel="noopener" style="text-decoration:none">Open TV window ↗</a>
    <button class="tbtn" data-act="undo" ${last ? "" : "disabled"}>Undo${last ? `<small>${esc(last.l)}</small>` : ""}</button>
    <button class="tbtn fix" data-act="fix">Fix</button>
    ${inRound ? `<button class="tbtn danger" data-confirm="endRound">End round</button>` : ""}
    <button class="tbtn danger" data-confirm="toLobby">Setup</button>
    <button class="tbtn danger" data-confirm="startOver" title="Clears scores and goes back to setup. Names stay.">Start over</button>
  </div>${guide()}`;
}
function playerTable(r, highlightTurn) {
  const inRound = S.players.filter(p => (!p.out || p.outRound === r) && (!TM() || !S.side || p.team === S.side)).map(p => p.id);
  const rk = ranked(r, inRound);
  const rows = S.players.filter(p => p.name.trim() && (!TM() || !S.side || p.team === S.side)).map(p => {
    const s = S.stats[r]?.[p.id] || {c: 0, w: 0, p: 0, b: 0};
    const out = p.out && p.outRound !== r;
    const badge = rk.any && !out ? (p.id === rk.strong ? `<span class="badge s">Strongest</span>` : p.id === rk.weak ? `<span class="badge w">Weakest</span>` : "") : "";
    return `<tr class="${highlightTurn && p.id === S.turn ? "cur" : ""} ${out ? "out" : ""}"><td>${esc(p.name)}${badge}</td><td class="n">${out ? "" : s.c}</td><td class="n">${out ? "" : s.w + s.p}</td><td class="n">${out ? "" : esc(fmt(s.b))}</td></tr>`;
  }).join("");
  return `<table class="ptable"><thead><tr><th>Contestant</th><th class="n">Right</th><th class="n">Wrong</th><th class="n">Banked</th></tr></thead><tbody>${rows}</tbody></table>`;
}
function miniLadder() {
  const L = ladder();
  return `<div class="mini">${L.map((v, i) => `<div class="${i < S.chain ? "lit" : i === S.chain ? "next" : ""} num">${v.toLocaleString()}</div>`).join("")}</div>`;
}
function qBlock(label) {
  const q = S.q;
  return `<div class="who"><span class="lbl">${label}</span><span class="nm lit-cyan">${esc(S.phase === "final" ? fName(S.final.turn) : pName(S.turn))}</span></div>
  <div class="qcard">
    <div class="qmeta"><span class="chip">${esc(CATS[q?.c]?.[0] || "Question")}</span><button class="tbtn" data-act="skipQ">Swap question</button></div>
    <p class="q">${esc(q?.q || "")}</p>
    <p class="a"><span>Answer</span><b>${esc(q?.a || "")}</b></p>
  </div>`;
}
function fixSheet() {
  const L = ladder(); const step = L[0];
  const inGame = S.phase !== "lobby";
  const ps = S.players.filter(p => p.name.trim());
  const isFinal = S.phase === "final" || S.phase === "finalIntro";
  const turnIds = isFinal ? (S.final?.p || []) : line().map(p => p.id);
  const curTurn = isFinal ? S.final?.turn : S.turn;
  const money = (key, label, val) => `<div class="frow"><span class="lbl">${label}</span><span class="val num">${esc(fmt(val))}</span>${[-step * 10, -step, step, step * 10].map(n => `<button class="pick" data-fix="${key}" data-n="${n}">${n > 0 ? "+" : "−"}${esc(fmt(Math.abs(n)))}</button>`).join("")}</div>`;
  let h = `<div class="sheet-back" data-act="closeFix"><div class="sheet" role="dialog" aria-label="Fix a mistake">
    <div class="frow"><h2>Fix a mistake</h2><span class="sp"></span><button class="pick" data-act="closeFix">Done</button></div>
    <p class="note">Every change here can be undone too. If you scored the last answer wrong, Undo is quickest.</p>`;
  if (undo.length) h += `<section><h4>Recent actions</h4><div class="histlist">${undo.slice(-8).reverse().map((u, i) => `<div><span>${esc(u.l)}</span><span>${i === 0 ? "latest" : ""}</span></div>`).join("")}</div>
    <div class="frow"><button class="pick" data-act="undo">Undo latest</button></div></section>`;
  if (["round", "intro", "final", "finalIntro"].includes(S.phase) && turnIds.length) h += `<section><h4>Who's answering</h4><div class="frow">${turnIds.map(id => `<button class="pick ${id === curTurn ? "on" : ""}" data-fix="setTurn" data-id="${esc(id)}">${esc(isFinal ? fName(id) : pName(id))}</button>`).join("")}</div></section>`;
  if (S.phase === "round") h += `<section><h4>Chain</h4><div class="frow">${L.slice(0, -1).map((v, i) => i).concat(L.length - 1).slice(0, L.length).map(i => `<button class="pick ${i === S.chain ? "on" : ""}" data-fix="setChain" data-n="${i}">${i === 0 ? "Empty" : esc(fmt(L[i - 1]))}</button>`).join("")}</div></section>
    <section><h4>Clock</h4><div class="frow"><span class="val num">${mmss(timeLeft())}</span><button class="pick" data-fix="adjClock" data-n="-10">−10s</button><button class="pick" data-fix="adjClock" data-n="10">+10s</button><button class="pick" data-fix="adjClock" data-n="30">+30s</button></div></section>`;
  if (inGame && S.phase !== "winner") h += `<section><h4>Money</h4>${["round", "intro"].includes(S.phase) ? money("adjBank", "Round bank", S.rb) : ""}${TM() && !isFinal ? money("adjPotA", esc(teamName("a")) + " pot", S.pots.a) + money("adjPotB", esc(teamName("b")) + " pot", S.pots.b) : money("adjPot", "Pot", S.total)}</section>`;
  if (TM() && (S.phase === "final" || S.phase === "winner")) h += `<section><h4>Winner</h4><div class="frow">${["ta", "tb"].map(id => `<button class="pick" data-fix="declareWinner" data-id="${id}">Make ${esc(pName(id))} the winner</button>`).join("")}</div></section>`;
  if (inGame) h += `<section><h4>Contestants</h4>${ps.map(p => `<div class="frow">${TM() ? `<span class="tname-${p.team}" style="min-width:90px;font-weight:800">${esc(teamName(p.team))}</span>` : ""}<input class="fld" style="max-width:260px" id="rn-${esc(p.id)}" data-rename="${esc(p.id)}" value="${esc(p.name)}" aria-label="Name for ${esc(p.name)}">
      ${p.out ? `<button class="pick" data-fix="revive" data-id="${esc(p.id)}">Bring back</button>` : (!isFinal && S.phase !== "winner" ? `<button class="pick bad" data-fix="remove" data-id="${esc(p.id)}">Take out</button>` : "")}
      ${S.phase === "final" || S.phase === "winner" ? (S.final?.p.includes(p.id) ? `<button class="pick" data-fix="declareWinner" data-id="${esc(p.id)}">Make winner</button>` : "") : ""}</div>`).join("")}</section>`;
  const jumps = [];
  if (["intro", "round", "roundEnd"].includes(S.phase)) jumps.push(`<button class="pick bad" data-confirm="restartRound">Restart this round</button>`);
  if (S.phase === "roundEnd") jumps.push(`<button class="pick" data-fix="reopenRound">Reopen the round (+15s)</button>`);
  if (S.phase === "reveal") jumps.push(`<button class="pick" data-fix="reopenVote">Undo the elimination and recount</button>`);
  if (TM() && ["intro", "round", "roundEnd", "vote", "reveal"].includes(S.phase)) jumps.push(`<button class="pick" data-confirm="teamEnd">Skip to the 1v1</button>`);
  else if (["intro", "roundEnd", "vote", "reveal"].includes(S.phase) && active().length >= 2) jumps.push(`<button class="pick" data-confirm="toFinalIntro">Skip to 1v1</button>`);
  if (jumps.length) h += `<section><h4>Jump</h4><div class="frow">${jumps.join("")}</div></section>`;
  return h + `</div></div>`;
}

function teamNext() {
  // What the big button does next in team mode, from roundEnd or reveal.
  const tn = t => esc(teamName(t));
  if (S.phase === "roundEnd" && S.side === "a") return `Hand over to ${tn("b")}`;
  if (S.phase === "reveal" && S.side === "a" && S.settings.teamVote && teamLine("b").length >= 2) return `Open ${tn("b")}'s vote`;
  if (S.phase === "roundEnd" && S.settings.teamVote) { if (teamLine("a").length >= 2) return `Open ${tn("a")}'s vote`; if (teamLine("b").length >= 2) return `Open ${tn("b")}'s vote`; }
  if (settled() || lastRound()) return "On to the 1v1";
  return `Set up round ${S.round + 1}`;
}
function renderHost() {
  const f = document.activeElement; const fid = f?.id; const sel = fid && f.selectionStart != null ? [f.selectionStart, f.selectionEnd] : null;
  const scrollY = window.scrollY, sheetScroll = $(".sheet-back")?.scrollTop;
  let h = "";
  switch (S.phase) {
    case "lobby": h = hostLobby(); break;
    case "intro": h = hostBar() + `<div class="hgrid"><div class="panel">
        <h3>Round ${S.round}${S.double ? " · Double round" : ""}${TM() ? ` · <span class="tname-${S.side}">${esc(teamName(S.side))}</span>` : ""}</h3>
        ${TM() ? `<p class="note">${S.side === "a" ? `${esc(teamName("a"))} plays first this round, then ${esc(teamName("b"))} gets the same time.` : `Now it's ${esc(teamName("b"))}'s turn. They need to beat ${esc(fmt(S.pots.a))} total for ${esc(teamName("a"))}.`}</p>` : ""}
        <p class="note">${mmss(roundSec() * 1000)} on the clock. ${S.round > 1 ? (TM() ? "The team's strongest player from last round goes first:" : "The strongest player from last round goes first:") : "First up:"} <b class="lit-cyan">${esc(pName(S.turn))}</b>. ${S.double ? "Every link is worth double. After this, the final two go head to head." : ""}</p>
        <button class="big-cta" data-act="beginRound">Start the clock</button>
        <p class="note">On a keyboard: <span class="kbd">B</span> banks, <span class="kbd">C</span> correct, <span class="kbd">X</span> wrong, <span class="kbd">P</span> pass, <span class="kbd">space</span> pauses, <span class="kbd">Z</span> undoes.</p>
      </div><div class="panel"><h3>${TM() ? esc(teamName(S.side)) + "'s line" : "The line"}</h3>${playerTable(S.round)}</div></div>`; break;
    case "round": {
      const L = ladder(); const stake = S.chain ? Math.min(L[S.chain - 1], L[L.length - 1] - S.rb) : 0;
      h = hostBar() + `<div class="hgrid"><div class="panel">
        ${qBlock("Question for")}
        <div class="pad">
          <button class="key bank" data-act="bank" ${S.chain ? "" : "disabled"}>${S.chain ? `Bank ${esc(fmt(stake))}<small>Tap when they shout Bank · B</small>` : `Bank<small>Nothing to bank yet. Needs a right answer first</small>`}</button>
          <button class="key ok" data-ans="correct">Correct<small>C</small></button>
          <button class="key no" data-ans="wrong">Wrong<small>X</small></button>
          <button class="key pass" data-ans="pass">Pass · P</button>
        </div>
      </div><div class="panel">
        <h3>The chain <small>${S.chain ? esc(fmt(L[S.chain - 1])) + " at stake" : "empty"}</small></h3>${miniLadder()}
        <h3>This round <small>question ${S.qn}</small></h3>${playerTable(S.round, true)}
      </div></div>`; break;
    }
    case "roundEnd": {
      const last = S.roundLog[S.roundLog.length - 1] || {};
      const why = S.endReason === "time" ? "Time's up." : S.endReason === "full" ? "The bank is full, the round ends early." : "Round ended.";
      h = hostBar() + `<div class="hgrid"><div class="panel">
        <h3>${why}</h3>
        <p class="note">${TM() ? esc(teamName(S.side)) + " banked" : "Banked this round"}: <b class="lit-gold">${esc(fmt(last.rb))}</b>${last.lost ? ` · lost in the unbanked chain: ${esc(fmt(last.lost))}` : ""}. ${TM() ? ["a", "b"].map(t => `${esc(teamName(t))}: <b class="lit-gold">${esc(fmt(S.pots[t]))}</b>`).join(" · ") : `The pot is now <b class="lit-gold">${esc(fmt(S.total))}</b>`}.</p>
        <button class="big-cta" data-act="toVote">${TM() ? teamNext() : S.double || active().length <= 2 ? "On to the 1v1" : "Open the vote"}</button>
        <p class="note">Ended by mistake? Use Undo, or Fix → Reopen the round.</p>
      </div><div class="panel"><h3>Who played how</h3>${playerTable(S.round)}<p class="note">Only you can see this. The big screen does not show who was strongest or weakest.</p></div></div>`; break;
    }
    case "vote": {
      const ids = line().map(p => p.id); const rk = ranked(S.round, ids);
      const bc = ballotCounts(), vb = validBallots();
      const tot = id => (S.votes[id] || 0) + (bc[id] || 0);
      const total = ids.reduce((s, id) => s + tot(id), 0);
      const inN = Object.keys(vb).length;
      const rows = ids.map(id => { const s = S.stats[S.round]?.[id] || {c: 0, w: 0, p: 0, b: 0};
        return `<div class="vote-row"><div><div class="vn">${esc(pName(id))}${rk.any && id === rk.strong ? `<span class="badge s">Strongest</span>` : rk.any && id === rk.weak ? `<span class="badge w">Weakest</span>` : ""}</div><div class="vs">${s.c} right · ${s.w + s.p} wrong · banked ${esc(fmt(s.b))}</div></div>
        <div class="stepper"><button data-vote="${esc(id)}" data-d="-1" aria-label="Remove a vote from ${esc(pName(id))}">−</button><span class="ledwin"><b class="led">${tot(id)}</b></span><button data-vote="${esc(id)}" data-d="1" aria-label="Add a vote for ${esc(pName(id))}">+</button></div></div>`; }).join("");
      const booth = `<div class="panel"><h3>${window.Phones ? "Phone votes" : "Pass-around phone"} <small>${inN} of ${ids.length} ballots in</small></h3>
        ${window.Phones ? `<p class="note">Everyone votes on their own phone. Only this computer gets the votes. If someone has no phone, tap + for them.</p>` : `<p class="note">Open this game on your own phone, tap <b>Pass-around phone</b>, and hand it to the first voter. After each vote there are 3 seconds to pass it on. The phone is signed in as you, so lock it to this page first: <b>Guided Access</b> on iPhone, <b>app pinning</b> on Android.</p>`}
        <div class="histlist" style="max-height:none">${ids.map(id => `<div><span>${esc(pName(id))}</span><span>${vb[id] ? `voted ✓ <button class="pick" style="padding:4px 8px;margin-left:6px" data-clearballot="${esc(id)}">Let them revote</button>` : "waiting…"}</span></div>`).join("")}</div>
        <label class="tog"><input type="checkbox" id="s-showTally" data-s="showTally" ${S.settings.showTally ? "checked" : ""}> Show the vote counts on the big screen at the reveal</label></div>`;
      const tie = S.tie ? `<div class="panel"><h3 class="lit-gold">It's a tie</h3><p class="note">The strongest player this round, <b class="lit-cyan">${esc(pName(rk.strong))}</b>, has the casting vote. Who goes?</p><div class="choice">${S.tie.map(id => `<button data-elim="${esc(id)}">${esc(pName(id))}</button>`).join("")}</div></div>` : "";
      h = hostBar() + `<div class="hgrid"><div class="panel">${TM() ? `<p class="note">Only <b class="tname-${S.side}">${esc(teamName(S.side))}</b> votes now, for one of their own teammates.</p>` : ""}${(S.need || 1) > 1 ? `<p class="note lit-gold" style="font-size:18px"><b>This vote cuts ${S.need} links</b> because last round's vote was skipped. The ${S.need} players with the most votes go, one reveal at a time.</p>` : ""}${S.cutN ? `<p class="note">${S.cutN} of ${S.need} cut so far.</p>` : ""}<h3>The votes <small>${total} of ${ids.length} in · only you can see this</small></h3><p class="note">${window.Phones ? "Phone votes" : "Votes from the pass-around phone"} count by themselves. Voting on paper instead? Tap + for each vote.</p>${rows}
        ${total > ids.length ? `<p class="note lit-red">That's more votes than players. Check the count.</p>` : ""}
        <button class="big-cta" data-act="reveal" ${total || S.cutN ? "" : "disabled"}>Reveal who's out on the big screen</button>
        ${S.cutN ? "" : `<button class="ghost-cta" data-confirm="skipVote">Skip this vote: nobody leaves, ${lastRound() ? "and the top scorer plays the 1v1" : `next round's vote cuts ${nextCuts(S.need || 1)}`}</button>`}</div><div style="display:grid;gap:14px;align-content:start">${tie}${booth}<div class="panel"><h3>Round stats</h3>${playerTable(S.round)}</div></div></div>`; break;
    }
    case "reveal": {
      const n = active().length;
      const more = !S.skipped && (S.cutN || 0) < (S.need || 1);
      if (more) { h = hostBar() + `<div class="hgrid"><div class="panel"><h3>${esc(pName(S.elim))} is out</h3><p class="note">That's ${S.cutN} of ${S.need} for this vote.</p>
        <button class="big-cta" data-act="revealNext">Reveal the next link out</button>
        <button class="ghost-cta" data-act="reopenVote">Wrong person? Go back to the vote</button></div>
        <div class="panel"><h3>Votes</h3>${line().concat(S.players.filter(p => p.out && p.outRound === S.round && (!TM() || p.team === S.side))).map(p => `<div class="vote-row"><div class="vn">${esc(p.name)}${p.out ? " (out)" : ""}</div><span class="ledwin" style="font-size:34px"><b class="led">${(S.tally || {})[p.id] || 0}</b></span></div>`).join("")}</div></div>`; break; }
      h = hostBar() + `<div class="hgrid"><div class="panel"><h3>${S.skipped ? `Vote skipped. Nobody leaves${TM() ? " " + esc(teamName(S.side)) : ""}` : esc(pName(S.elim)) + " is out"}</h3>${S.skipped && !lastRound() ? `<p class="note">Next round's vote${TM() ? ` for ${esc(teamName(S.side))}` : ""} will cut ${(S.skip?.[skipKey()] || 0) + 1} links (as long as enough players are left).</p>` : ""}
        ${TM() ? `<p class="note">${esc(teamName(S.side))} has ${line().length} left.${line().length === 1 ? ` <b>${esc(line()[0].name)}</b> plays the 1v1 for them.` : ""}</p><button class="big-cta" data-act="nextRound">${teamNext()}</button>` : `<p class="note">${n > 2 ? `${n} players left. Next round is ${mmss(roundSec(S.round + 1) * 1000)}.` : n === 2 ? (S.settings.bonusRound ? "Two left. Next is the double round, then the 1v1." : "Two left. On to the 1v1.") : ""}</p>
        <button class="big-cta" data-act="nextRound">${n === 2 && !S.settings.bonusRound ? "Set up the 1v1" : n === 2 ? "Set up the double round" : "Set up round " + (S.round + 1)}</button>`}
        <button class="ghost-cta" data-act="reopenVote">${S.skipped ? "Changed your mind? Go back to the vote" : "Wrong person? Go back to the vote"}</button></div>
        <div class="panel"><h3>Votes</h3>${line().concat(S.players.filter(p => p.id === S.elim)).map(p => `<div class="vote-row"><div class="vn">${esc(p.name)}</div><span class="ledwin" style="font-size:34px"><b class="led">${(S.tally || S.votes)[p.id] || 0}</b></span></div>`).join("")}</div></div>`; break;
    }
    case "finalIntro": {
      const fz = S.final;
      h = hostBar() + `<div class="hgrid"><div class="panel"><h3>The 1v1</h3>
        <p class="note">${FINAL_Q} questions each, taking turns. Most right wins the pot of <b class="lit-gold">${esc(fmt(S.total))}</b>. If it's level after ${FINAL_Q} each, it goes to sudden death in pairs.</p>
        <p class="note">${TM() ? `The winner takes both pots for their team. No help from teammates.${fz.p.some(fLead) ? ` ${esc(pName(fz.p.find(fLead)))} banked more, so ${esc(fName(fz.p.find(fLead)))} starts one point ahead.` : ""} The first name answers first.` : "Who answers first? The strongest player from the last round goes first by default."}</p>
        <div class="choice">${fz.p.map((id, i) => `<button class="${i === 0 ? "on" : ""}" ${i === 0 ? "" : 'data-act="swapFirst"'}>${esc(fName(id))}${i === 0 ? " goes first" : ""}</button>`).join("")}</div>
        ${fz.who ? ["a", "b"].filter(t => teamLine(t).length > 1).map(t => `<p class="note">Who plays for <b class="tname-${t}">${esc(teamName(t))}</b>? The top scorer is picked, but the team can choose.</p><div class="frow">${teamLine(t).map(p => `<button class="pick ${fz.who["t" + t] === p.id ? "on" : ""}" aria-pressed="${fz.who["t" + t] === p.id}" data-fix="setChampion" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join("")}</div>`).join("") : ""}
        <button class="big-cta" data-act="beginFinal">Start the 1v1</button></div></div>`; break;
    }
    case "final": {
      const fz = S.final;
      const board = fz.p.map(id => `<div class="vote-row"><div class="vn">${esc(fName(id))}</div><div class="marks">${fLead(id) ? `<span class="mk lead" title="Banked more">+1</span>` : ""}${Array.from({length: Math.max(FINAL_Q, fz.m[id].length)}, (_, i) => { const v = fz.m[id][i]; return `<span class="mk ${v === true ? "y" : v === false ? "n" : ""}">${v === true ? "✓" : v === false ? "✗" : ""}</span>`; }).join("")}</div></div>`).join("");
      h = hostBar() + `<div class="hgrid"><div class="panel">${qBlock(fz.sd ? "Sudden death for" : "Question for")}
        <div class="pad"><button class="key ok" data-final="1">Correct<small>C</small></button><button class="key no" data-final="0">Wrong<small>X</small></button></div></div>
        <div class="panel"><h3>Score${fz.sd ? " · Sudden death" : ""}</h3>${board}<p class="note">Pot: <b class="lit-gold">${esc(fmt(S.total))}</b></p></div></div>`; break;
    }
    case "winner":
      h = hostBar() + `<div class="hgrid"><div class="panel"><h3>${esc(pName(S.winner))} wins ${esc(fmt(S.total))}</h3>${TM() ? `<p class="note">${fPlayer(S.winner) ? `${esc(fName(S.winner))} won the 1v1. ` : ""}The two pots: ${["a", "b"].map(t => `${esc(teamName(t))} <b class="lit-gold">${esc(fmt(S.pots[t]))}</b>`).join(" · ")}</p>` : ""}
        <p class="note">${S.roundLog.length} rounds played. ${used.size} questions asked so far across all games; they won't come up again.</p>
        <button class="big-cta" data-act="newGameKeep">Play again, same players</button>
        <button class="ghost-cta" data-act="newGameFresh">New game with new players</button></div>
        <div class="panel"><h3>Tonight's series <small>${S.series?.games || 0} game${S.series?.games === 1 ? "" : "s"} played</small></h3>${seriesTable()}<p class="note">Play again to keep the series going. Wins and winnings add up until you start fresh with new players or reset the series in setup.</p>
        <h3>Round by round</h3><table class="ptable"><thead><tr><th>Round</th><th class="n">Banked</th></tr></thead><tbody>${S.roundLog.map(r => `<tr><td>${r.round}${r.double ? " (double)" : ""}${r.side ? " · " + esc(teamName(r.side)) : ""}</td><td class="n">${esc(fmt(r.rb))}</td></tr>`).join("")}</tbody></table></div></div>`; break;
  }
  app.innerHTML = `<div class="host">${h}</div>${fixOpen ? fixSheet() : ""}`;
  if (fixOpen && sheetScroll != null) { const sb = $(".sheet-back"); if (sb) sb.scrollTop = sheetScroll; }
  if (scrollY) window.scrollTo(0, scrollY);
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); if (sel && el.setSelectionRange) try { el.setSelectionRange(...sel); } catch {} } }
}
const MIN_ROWS = 15;
function hostLobby() {
  const st = S.settings;
  while (S.players.length < MIN_ROWS) S.players.push({id: uid(), name: "", members: "", out: false}); // blank rows are skipped at start
  const tm = TM();
  if (tm) S.players.forEach((p, i) => { if (p.team !== "a" && p.team !== "b") p.team = i % 2 ? "b" : "a"; });
  const rows = S.players.map((p, i) => `<div class="prow">
    <span class="idx">${i + 1}</span>
    <input class="fld" id="pn-${esc(p.id)}" data-pid="${esc(p.id)}" data-f="name" aria-label="Player ${i + 1}" value="${esc(p.name)}" placeholder="${tm ? "Player name" : "Player or team name"}" autocomplete="off" enterkeyhint="next">
    ${tm ? `<button class="tbtn-team ${p.team}" data-team="${esc(p.id)}" aria-label="Team for row ${i + 1}, tap to switch">${esc(teamName(p.team))}</button>` : `<input class="fld mem" id="pm-${esc(p.id)}" data-pid="${esc(p.id)}" data-f="members" aria-label="Team members for row ${i + 1}" value="${esc(p.members || "")}" placeholder="Team members (optional)" autocomplete="off">`}
    <div class="rowbtns"><button class="icobtn" data-move="${esc(p.id)}" data-d="-1" aria-label="Move up">↑</button><button class="icobtn" data-move="${esc(p.id)}" data-d="1" aria-label="Move down">↓</button><button class="icobtn" data-del="${esc(p.id)}" aria-label="Remove">✕</button></div>
  </div>`).join("");
  const named = S.players.filter(p => p.name.trim()).length;
  const nA = S.players.filter(p => p.name.trim() && p.team === "a").length, nB = S.players.filter(p => p.name.trim() && p.team === "b").length;
  const ready = tm ? nA >= 1 && nB >= 1 : named >= 2;
  const unused = unusedCount();
  return `<div class="hbar"><div class="rd">Loosest Link<small>Setup</small></div><span class="sp"></span><button class="tbtn" data-go="home">All games</button>${syncChip()}<a class="tbtn" href="${Hub.url}#screen" target="_blank" rel="noopener" style="text-decoration:none">Open TV window ↗</a><button class="tbtn" data-act="undo" ${undo.length ? "" : "disabled"}>Undo${undo.length ? `<small>${esc(undo[undo.length - 1].l)}</small>` : ""}</button><button class="tbtn danger" data-confirm="startOver" title="Clears scores and goes back to setup. Names stay.">Start over</button></div>
  ${guide()}<div class="hgrid">
    <div class="panel">
      <h3>Contestants <small>${tm ? `${esc(teamName("a"))} ${nA} · ${esc(teamName("b"))} ${nB}` : named + " ready"} · seating order sets who answers first</small></h3>
      <div class="choice" style="margin-bottom:10px"><button class="${tm ? "" : "on"}" data-act="modeSolo" style="font-size:18px">Everyone for themselves</button><button class="${tm ? "on" : ""}" data-act="modeTeams" style="font-size:18px">Two teams</button></div>
      <input class="fld" id="gtitle" aria-label="Game title" data-s="title" value="${esc(S.title)}" placeholder="Game title on the big screen" style="font-weight:700">
      ${tm ? `<div class="teamnames"><input class="fld tname-a" id="s-tA" aria-label="First team name" data-s="tA" value="${esc(S.settings.tA || "")}" placeholder="Team Ice" maxlength="24" style="font-weight:800"><input class="fld tname-b" id="s-tB" aria-label="Second team name" data-s="tB" value="${esc(S.settings.tB || "")}" placeholder="Team Blaze" maxlength="24" style="font-weight:800"></div>
      <p class="note">Each team plays its own timed round and banks into its own pot. Tap the team button on a row to move that player across.</p>` : ""}
      ${rows || `<p class="note">No one in the line yet. Add a player or team for each contestant. Enter a team name and its members if you're playing in teams.</p>`}
      <p class="note">Type a name in each row you need. Rows left blank are skipped when the game starts.</p>
      <div class="choice"><button data-act="addPlayer" style="font-size:18px">+ 5 more rows</button><button data-act="shuffle" style="font-size:18px">Shuffle seats</button></div>
      <button class="big-cta" data-act="startGame" ${ready ? "" : "disabled"}>${ready ? "Start the game" : tm ? "Each team needs a player" : "Add at least 2 contestants"}</button>
    </div>
    <div class="panel">
      <details class="adv" ${advOpen ? "open" : ""}><summary>Game settings <small>already set up, change them only if you want to</small></summary>
      <div class="setg">
        <label>First round length<select class="fld" id="s-roundSec" data-s="roundSec">${[60, 90, 120, 150, 180, 210, 240, 300, 360].map(v => `<option value="${v}" ${st.roundSec == v ? "selected" : ""}>${mmss(v * 1000)}</option>`).join("")}</select></label>
        <label>Each round gets shorter by<select class="fld" id="s-stepSec" data-s="stepSec">${[0, 10, 15, 20].map(v => `<option value="${v}" ${st.stepSec == v ? "selected" : ""}>${v ? v + " seconds" : "no change"}</option>`).join("")}</select></label>
        <label>The chain<select class="fld" id="s-ladder" data-s="ladder">${Object.entries(LADDERS).map(([k, l]) => `<option value="${k}" ${st.ladder === k ? "selected" : ""}>${l.name}</option>`).join("")}</select></label>
        <label>Currency or unit<input class="fld" id="s-unit" data-s="unit" value="${esc(st.unit)}" placeholder="pts, $, £, beers…" maxlength="10"></label>
      </div>
      <p class="note">Links: ${ladder().map(v => esc(fmt(v))).join(" → ")}</p>
      <label class="tog"><input type="checkbox" id="s-showQ" data-s="showQ" ${st.showQ ? "checked" : ""}> Show the question on the big screen, 3.5 seconds after the last answer</label>
      ${tm ? `<div class="setg"><label>Most rounds (each team plays once per round)<select class="fld" id="s-teamRounds" data-s="teamRounds">${[2, 3, 4, 5, 6, 8, 10, 0].map(v => `<option value="${v}" ${st.teamRounds == v ? "selected" : ""}>${v || "No limit"}</option>`).join("")}</select></label></div>
      <label class="tog"><input type="checkbox" id="s-teamVote" data-s="teamVote" ${st.teamVote ? "checked" : ""}> After each round, each team votes off its own weakest link (the last one left plays the 1v1)</label>
      <p class="note">When each team is down to one player, those two play 1v1 for both pots. The team that banked more starts one point ahead. If the rounds run out first, each team's top scorer plays.</p>` : `<label class="tog"><input type="checkbox" id="s-bonusRound" data-s="bonusRound" ${st.bonusRound ? "checked" : ""}> The last two play a double-value round together before their 1v1</label>`}
      <h3>Question topics</h3>
      <div class="cats">${Object.entries(CATS).map(([k, [n]]) => `<button class="cat ${st.cats[k] ? "on" : ""}" data-cat="${k}" aria-pressed="${!!st.cats[k]}">${n}</button>`).join("")}</div>
      <p class="note">${qLoaded ? `<b class="num">${unused.toLocaleString()}</b> questions you haven't used yet. Anything asked is remembered so it never comes up again.` : "Loading questions…"}</p>
      <button class="ghost-cta" data-act="gen" ${genBusy ? "disabled" : ""}>${genBusy ? "Claude is writing questions…" : "Get 40 fresh questions from Claude"}</button>
      </details>${S.series?.games ? `<h3>Tonight's series <small>${S.series.games} game${S.series.games === 1 ? "" : "s"} so far · next is game ${S.series.games + 1}</small></h3>${seriesTable()}<button class="ghost-cta" data-confirm="resetSeries">Reset the series</button>` : ""}
    </div>
  </div>`;
}

/* ---------- host events ---------- */
let lobbyT;
function lobbySave() { clearTimeout(lobbyT); lobbyT = setTimeout(() => { S.rev++; commit(); }, 400); }
const confirmArm = {};
function armConfirm(key, b, text = "Tap again to confirm") {
  if (confirmArm[key]) { confirmArm[key] = false; return true; }
  confirmArm[key] = true; const old = b.innerHTML; b.textContent = text;
  setTimeout(() => { confirmArm[key] = false; if (b.isConnected) b.innerHTML = old; }, 2500);
  return false;
}
app.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b && e.target.classList?.contains("sheet-back")) { fixOpen = false; render(); return; }
  if (!b || b.disabled) return;
  if (b.dataset.go !== undefined) { Hub.go(b.dataset.go); return; }
  if (VIEW() === "booth" && b.dataset.booth) return boothClick(b.dataset);
  if (VIEW() !== "host") return;
  const d = b.dataset;
  if (d.act) {
    const a = d.act;
    if (a === "undo") return doUndo();
    if (a === "fix") { fixOpen = true; render(); return; }
    if (a === "closeFix") { fixOpen = false; render(); return; }
    if (a === "gen") return genQuestions(40);
    if (a === "addPlayer") { for (let i = 0; i < 5; i++) S.players.push({id: uid(), name: "", members: "", out: false}); S.rev++; commit(); render(); return; }
    if (a === "shuffle") return act("shufflePlayers");
    if (a === "modeSolo") return act("setMode", false);
    if (a === "modeTeams") return act("setMode", true);
    if (a === "newGameKeep") return act("newGame", true);
    if (a === "newGameFresh") return act("newGame", false);
    if (a === "beginRound" && !qLoaded) return toast("Questions are still loading.");
    if (a === "reopenVote") return act("reopenVote");
    return act(a);
  }
  if (d.confirm) {
    if (!armConfirm(d.confirm, b)) return;
    if (d.confirm === "endRound") return act("finishRound", "manual");
    if (d.confirm === "toLobby") { fixOpen = false; return act("backToLobby"); }
    if (d.confirm === "restartRound") return act("restartRound");
    if (d.confirm === "toFinalIntro") { fixOpen = false; return act("toFinalIntro"); }
    if (d.confirm === "resetSeries") return act("resetSeries");
    if (d.confirm === "startOver") { fixOpen = false; return act("startOver"); }
    if (d.confirm === "skipVote") return act("skipVote");
    if (d.confirm === "teamEnd") { fixOpen = false; return act("teamEnd"); }
    return;
  }
  if (d.fix) { const arg = d.id !== undefined ? d.id : +d.n; if (["reopenRound", "reopenVote"].includes(d.fix)) fixOpen = false; return act(d.fix, arg); }
  if (d.ans) return act("answer", d.ans);
  if (d.final) return act("finalMark", d.final === "1");
  if (d.vote) return act("vote", d.vote, +d.d);
  if (d.elim) return act("eliminate", d.elim);
  if (d.clearballot) return clearBallot(d.clearballot);
  if (d.cat) { S.settings.cats[d.cat] = !S.settings.cats[d.cat]; S.rev++; commit(); render(); return; }
  if (d.del) { const p = pById(d.del); if (p && p.name.trim() && !armConfirm("del" + d.del, b, "?")) return; return act("delPlayer", d.del); }
  if (d.move) return act("movePlayer", d.move, +d.d);
  if (d.team) return act("setTeam", d.team);
});
function addNames(names) {
  const list = names.map(n => n.trim()).filter(Boolean).slice(0, 30);
  if (!list.length) { toast("Type a name first."); return false; }
  list.forEach(n => S.players.push({id: uid(), name: n.slice(0, 40), members: "", out: false}));
  S.rev++; commit(); render(); toast(list.length === 1 ? `Added ${list[0]}.` : `Added ${list.length} contestants.`); return true;
}
app.addEventListener("submit", e => {
  e.preventDefault();
  if (VIEW() !== "host" || e.target.id !== "addform") return;
  const inp = $("#newname"); if (addNames([inp?.value || ""])) { const n = $("#newname"); if (n) { n.value = ""; n.focus(); } }
});
app.addEventListener("click", e => {
  const b = e.target.closest?.("[data-bulk]"); if (!b || VIEW() !== "host") return;
  const ta = $("#bulknames"); if (addNames((ta?.value || "").split(/\n|,/))) { const t = $("#bulknames"); if (t) t.value = ""; }
});
app.addEventListener("input", e => {
  if (VIEW() !== "host") return; const t = e.target;
  if (t.dataset.pid) { const p = pById(t.dataset.pid); if (p) { p[t.dataset.f] = t.value; lobbySave(); const named = S.players.filter(p => p.name.trim()).length; const cnt = t.closest(".panel")?.querySelector("h3 small"); if (cnt) cnt.textContent = (TM() ? ["a", "b"].map(k => teamName(k) + " " + S.players.filter(p => p.name.trim() && p.team === k).length).join(" · ") : named + " ready") + " · seating order sets who answers first"; const ok = TM() ? ["a", "b"].every(t => S.players.some(p => p.name.trim() && p.team === t)) : named >= 2; const btn = $('[data-act="startGame"]'); if (btn) { btn.disabled = !ok; btn.textContent = ok ? "Start the game" : TM() ? "Each team needs a player" : "Add at least 2 contestants"; } } }
  else if (t.dataset.s === "title") { S.title = t.value; lobbySave(); }
  else if (t.dataset.s === "tA" || t.dataset.s === "tB") { S.settings[t.dataset.s] = t.value.slice(0, 24); lobbySave(); }
  else if (t.dataset.s === "unit") { S.settings.unit = t.value.trim(); lobbySave(); }
});
app.addEventListener("change", e => {
  if (VIEW() !== "host") return; const t = e.target;
  if (t.dataset.rename) { if (t.value.trim() && t.value.trim() !== pName(t.dataset.rename)) act("rename", t.dataset.rename, t.value); return; }
  const k = t.dataset.s; if (!k || k === "title") return;
  if (k === "tA" || k === "tB") { render(); return; }
  if (k === "unit") { render(); return; }
  S.settings[k] = t.type === "checkbox" ? t.checked : (k === "ladder" ? t.value : +t.value);
  S.rev++; commit(); render();
});
app.addEventListener("keydown", e => {
  if (VIEW() === "host" && e.key === "Enter" && e.target.dataset?.f === "name") { e.preventDefault(); const ins = [...document.querySelectorAll('[data-f="name"]')]; const nx = ins[ins.indexOf(e.target) + 1]; if (nx) nx.focus(); else e.target.blur(); }
});
document.addEventListener("keydown", e => {
  if (VIEW() !== "host" || e.target.closest?.("input,select,textarea") || e.metaKey || e.ctrlKey || e.altKey || e.repeat || document.querySelector("dialog[open]")) return;
  const k = e.key.toLowerCase();
  if (k === " " && e.target.closest?.("button,a,summary")) return; // the focused control gets its own key
  if (k === "escape" && fixOpen) { fixOpen = false; render(); return; }
  if (fixOpen) return;
  if (S.phase === "round") {
    if (k === "b") act("bank"); else if (k === "c") act("answer", "correct"); else if (k === "x") act("answer", "wrong"); else if (k === "p") act("answer", "pass");
    else if (k === " ") { e.preventDefault(); act("toggleClock"); }
  } else if (S.phase === "final") { if (k === "c") act("finalMark", true); else if (k === "x") act("finalMark", false); }
  if (k === "z") doUndo();
});

/* ---------- big screen ---------- */
let seenFlash = 0, lastPhase = null, lastSecond = -1, lastTurnShown = null, lastQShown = null, lastMarks = "";
function chainSVG(anim, demo) {
  const L = ladder(), n = L.length, f = S.flash, W = 200, RH = 58, GAP = 24, step = RH + GAP, H = n * RH + (n - 1) * GAP + 16;
  const yOf = i => H - 8 - RH - i * step;
  const breaking = anim && f && (f.k === "wrong" || f.k === "pass" || f.k === "bank");
  const litN = demo ?? (breaking ? (f.prev || 0) : S.chain);
  let con = "", rings = "";
  for (let i = 0; i < n - 1; i++) {
    const y1 = yOf(i + 1) + RH - 16, y2 = yOf(i) + 16, hot = i + 1 < litN;
    con += `<rect class="cn" x="${W / 2 - 11}" y="${y1}" width="22" height="${y2 - y1}" rx="11" fill="url(#${hot ? "gEH" : "gE"})"/><rect x="${W / 2 - 3}" y="${y1 + 8}" width="6" height="${y2 - y1 - 16}" rx="3" fill="#000" opacity=".45"/>`;
  }
  for (let i = n - 1; i >= 0; i--) {
    const y = yOf(i);
    let cls = i < litN ? "lit" : "", style = "";
    if (!breaking && i === S.chain && S.phase === "round") cls = "next";
    if (anim && f?.k === "correct" && i === S.chain - 1) cls += " forge";
    if (breaking && i < litN) {
      if (f.k === "bank") { cls = "lit sink"; style = `style="--d:${(i + 1) * 1.6};animation-delay:${i * 45}ms"`; }
      else { cls = "lit snap"; style = `style="--r:${(i % 2 ? -1 : 1) * (10 + i * 4)}deg;animation-delay:${(litN - i) * 45}ms"`; }
    }
    const lit = cls.includes("lit");
    rings += `<g class="rk ${cls} ${i === n - 1 ? "top" : ""}" ${style}>
      <rect class="halo" x="7" y="${y - 7}" width="${W - 14}" height="${RH + 14}" rx="${(RH + 14) / 2}" fill="none" stroke="#86a8ff" stroke-width="3"/>
      <rect x="16" y="${y}" width="${W - 32}" height="${RH}" rx="${RH / 2}" fill="${lit ? "#2b62f0" : "#141415"}" stroke="url(#${lit ? "gH" : "gS"})" stroke-width="11" ${lit ? '' : ""}/>
      <rect x="21.5" y="${y + 5.5}" width="${W - 43}" height="${RH - 11}" rx="${(RH - 11) / 2}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="1.5"/>
      <text class="rv" x="${W / 2}" y="${y + RH / 2 + 1}" text-anchor="middle" dominant-baseline="central">${L[i].toLocaleString()}</text></g>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Chain: ${S.chain} of ${n} links built"><defs>
    <linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eaec"/><stop offset=".32" stop-color="#94989f"/><stop offset=".55" stop-color="#34363b"/><stop offset=".8" stop-color="#b0b3b9"/><stop offset="1" stop-color="#3e4046"/></linearGradient>
    <linearGradient id="gH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#e6e8ec"/><stop offset=".62" stop-color="#86a8ff"/><stop offset="1" stop-color="#777b83"/></linearGradient>
    <linearGradient id="gE" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#222326"/><stop offset=".42" stop-color="#b9bcc2"/><stop offset=".7" stop-color="#6e7178"/><stop offset="1" stop-color="#1b1c1f"/></linearGradient>
    <linearGradient id="gEH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4c4f55"/><stop offset=".42" stop-color="#f2f3f5"/><stop offset=".7" stop-color="#86a8ff"/><stop offset="1" stop-color="#4c4f55"/></linearGradient>
  </defs>${con}${rings}</svg>`;
}
function vaultHTML() {
  return `<div class="vault" id="bankbox"><div class="vl"><i></i><span>Bank</span><i></i></div>
    <div class="ledwin gold"><b class="led gold" id="rb">${esc(fmt(S.rb))}</b></div>
    ${TM() ? ["a", "b"].map(t => `<div class="potrow ${S.side === t ? "tcur" : ""}"><span class="tn tname-${t}">${esc(teamName(t))}</span><span class="ledwin gold"><b class="led gold">${esc(fmt(S.pots[t]))}</b></span></div>`).join("") : `<div class="potrow"><span>Pot</span><span class="ledwin gold"><b class="led gold">${esc(fmt(S.total))}</b></span></div>`}</div>`;
}
function ladderHTML(anim) { return `<div class="ladder"><div class="links">${chainSVG(anim)}</div></div>`; }
function podsHTML(curId, o = {}) {
  const list = o.list || S.players.filter(p => p.name.trim() && (!TM() || !S.side || p.team === S.side));
  const cards = list.map((p, i) => `<div class="pod ${TM() && p.team ? "tm-" + p.team : ""} ${p.id === curId && !p.out ? "cur" : ""} ${p.out && p.id !== o.hit ? "out" : ""} ${p.id === o.hit ? "hit" : ""}" style="animation-delay:${o.tally ? i * 280 : i * 80}ms">
    ${o.tally ? `<span class="ledwin tal"><b class="led">${(S.tally || S.votes)[p.id] || 0}</b></span>` : ""}
    <div class="plate"><span style="--len:${p.name.length}">${esc(p.name)}</span></div><div class="base"></div></div>`), per = list.length > 7 ? Math.ceil(list.length / (list.length > 20 ? 3 : 2)) : 7; // big groups stand in rows, so every name can be read
  return `<div class="pods ${list.length > 7 ? "crowd" : ""}">${cards.map((c, i) => (i % per ? "" : `${i ? "</div>" : ""}<div class="podrow">`) + c).join("")}${cards.length ? "</div>" : ""}</div>`;
}
function clockHTML() {
  return `<div class="clockpanel ${S.timer.running ? "" : "paused"}" id="stimer"><span class="ledwin"><b class="led" id="stime">${mmss(timeLeft())}</b></span><div class="segs" id="segs">${"<i></i>".repeat(30)}</div></div>`;
}
// The TV holds each new question back after an answer. Timed on the TV itself, so device clocks don't matter.
const Q_HOLD = 3500;
let holdUntil = 0, holdT = 0, holdWas = false;
function holdQuestion(changed, isNew) {
  if (changed) {
    if (!S.flash) holdUntil = 0; // undo, or the first question of a round
    else if (S.q && S.qHold === S.q.id && isNew) holdUntil = now() + Q_HOLD;
  }
  clearTimeout(holdT);
  const left = holdUntil - now(), held = !!S.q && left > 0, revealed = holdWas && !held;
  if (held) holdT = setTimeout(() => { if (VIEW() === "screen") render(); }, left + 10);
  holdWas = held; return {held, revealed};
}
function qbarHTML(q, label, isNewQ, held) {
  if (!q) return "";
  if (held) return `<div class="qbar"><span class="qtab">${esc(label || CATS[q.c]?.[0] || "Question")}</span><div class="qbody"><p class="dim">Next question</p></div></div>`;
  return `<div class="qbar ${isNewQ ? "in" : ""}"><span class="qtab">${esc(label || CATS[q.c]?.[0] || "Question")}</span><div class="qbody">${S.settings.showQ ? `<p>${esc(q.q)}</p>` : `<p class="dim">Question ${S.qn || ""}</p>`}</div></div>`;
}
function flashHTML(f) {
  if (!f) return "";
  const ans = f.ans ? `<small>${f.k === "correct" ? esc(f.ans) : "The answer was " + esc(f.ans)}</small>` : "";
  const m = {correct: ["correct", "lit-good", "Correct" + ans], wrong: ["wrong", "lit-red", "Snapped" + ans], pass: ["wrong", "lit-red", "Passed" + ans], bank: ["bank", "lit-gold", (f.full ? "Bank full" : "Banked") + `<small>+${esc(fmt(f.amt))}</small>`]}[f.k];
  return m ? `<div class="sweep ${m[0]}"></div>${m[0] === "wrong" ? '<div class="strobe"></div>' : ""}<div class="flash ${m[0]}"><div class="fw ${m[1]}">${m[2]}</div></div>` : "";
}
function screenCtrl() { return `<div class="scr-ctrl" id="sctrl">${syncChip()}<button id="sfx">${AU.on ? "Sound on (M)" : "Turn sound on"}</button><button id="fs">Full screen (F)</button></div>`; }

function renderScreen() {
  const f = S.flash; const isNew = f && f.at !== seenFlash && now() - f.at < 4000;
  const fresh = isNew || (f && f.at === seenFlash && now() - f.at < 1200);
  const phaseChanged = S.phase !== lastPhase; const prevPhase = lastPhase; lastPhase = S.phase;
  const turnNow = S.phase === "final" ? S.final?.turn : S.turn;
  const turnChanged = turnNow !== lastTurnShown; lastTurnShown = turnNow;
  const qChanged = (S.q?.id || null) !== lastQShown; lastQShown = S.q?.id || null;
  const hold = holdQuestion(qChanged, isNew);
  if (isNew) { seenFlash = f.at; playFlash(f); }
  if (phaseChanged && prevPhase !== null) phaseSound();
  let body = "", overlay = "", shake = false;
  switch (S.phase) {
    case "lobby": {
      const ps = S.players.filter(p => p.name.trim());
      body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        ${LOGO.replace("<svg", '<svg style="width:calc(var(--u)*14)"')}
        <div class="huge">${titleHTML(S.title)}</div>
        ${S.series?.games ? `<div class="kicker">Game ${S.series.games + 1} of tonight's series${seriesRows()[0] ? ` · ${esc(seriesRows()[0].name)} leads with ${seriesRows()[0].w} win${seriesRows()[0].w === 1 ? "" : "s"}` : ""}</div>` : ""}
        <div class="sub">${ps.length && TM() ? `<b class="tname-a">${esc(teamName("a"))}</b> vs <b class="tname-b">${esc(teamName("b"))}</b>. Each team builds its own chain and votes out its own. The last one from each side plays 1v1 for both pots.` : ps.length ? `<b>${ps.length} contestants</b> in tonight's line. Answer in a row to build the chain. Bank before it snaps.` : "Waiting for the host to set up the line."}</div>
      </div></div>${ps.length ? podsHTML(null, TM() ? {list: ["a", "b"].flatMap(t => ps.filter(p => p.team === t))} : {}) : ""}</div>`; break;
    }
    case "intro":
      body = `<div class="stage">${ladderHTML(false)}<div class="main" style="grid-template-rows:auto 1fr"><div class="topline"><span class="sp"></span>${vaultHTML()}</div><div class="hero left">
        <div class="kicker">${TM() ? `Round ${S.round}${S.settings.teamRounds ? " of " + S.settings.teamRounds : ""} · ${line().length} in the line` : S.double ? "Double round · every link worth twice as much" : active().length + " left in the line"}</div>
        ${TM() ? `<div class="huge slam tname-${S.side}">${esc(teamName(S.side))}</div>` : `<div class="huge slam"><span class="lit-ice">Round</span> <span class="lit-cyan">${S.double ? "×2" : S.round}</span></div>`}
        <div class="sub"><b>${mmss(roundSec() * 1000)}</b> on the clock. First up: <b>${esc(pName(S.turn))}</b>.</div>
      </div></div>${podsHTML(S.turn)}</div>`; break;
    case "round": {
      const p = pById(S.turn);
      const nmSize = (Math.min(8, 8 * 9 / Math.max(9, (p?.name || "").length)) * (line().length > 7 ? .8 : 1)).toFixed(2); // rows of cards leave less height
      body = `<div class="stage">${ladderHTML(fresh)}<div class="main">
        <div class="topline"><div class="rtag"><small>${S.double ? "Double round" : "Round"}</small><b class="${S.double ? "lit-cyan" : "lit-ice"}">${S.double ? "×2" : S.round}</b></div><span class="sp"></span>${vaultHTML()}${clockHTML()}</div>
        <div class="upnow ${turnChanged ? "in" : ""}"><small>${TM() ? `<span class="tname-${S.side}">${esc(teamName(S.side))}</span> · ` : ""}Up now</small><div class="nm lit-ice" style="font-size:calc(var(--u)*${nmSize})">${esc(p?.name || "")}</div>${p?.members ? `<div class="mem">${esc(p.members)}</div>` : ""}</div>
        ${qbarHTML(S.q, null, qChanged || hold.revealed, hold.held)}
      </div>${podsHTML(S.turn)}</div>`;
      if (fresh) { overlay = flashHTML(f); shake = isNew && (f.k === "wrong" || f.k === "pass"); }
      break;
    }
    case "roundEnd": {
      const last = S.roundLog[S.roundLog.length - 1] || {};
      body = `<div class="stage">${ladderHTML(fresh)}<div class="main" style="grid-template-rows:auto 1fr"><div class="topline"><span class="sp"></span>${vaultHTML()}</div><div class="hero left">
        <div class="kicker">${S.endReason === "time" ? "Time's up" : S.endReason === "full" ? "The bank is full" : "Round over"}</div>
        <div class="huge lit-gold num" id="countup" data-to="${last.rb || 0}">${esc(fmt(last.rb || 0))}</div>
        <div class="sub">${TM() ? `banked by <b class="tname-${S.side}">${esc(teamName(S.side))}</b>` : "banked"} in round ${S.round}${last.lost ? `, with <b>${esc(fmt(last.lost))}</b> left unbanked on the chain` : ""}. ${TM() ? `${esc(teamName(S.side))}'s pot is now <b>${esc(fmt(S.pots[S.side]))}</b>.` : `The pot is now <b>${esc(fmt(S.total))}</b>.`}</div>
      </div></div>${podsHTML(null)}</div>`;
      if (fresh) overlay = flashHTML(f);
      break;
    }
    case "vote":
      body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        <div class="kicker">${TM() ? `<span class="tname-${S.side}">${esc(teamName(S.side))}</span> · round ${S.round}` : `Round ${S.round} · pot ${esc(fmt(S.total))}`}</div>
        <div class="huge slam">${(S.need || 1) > 1 ? `<span class="lit-ice">Cut ${S.need === 2 ? "two" : S.need}</span> <span class="lit-red">links</span>` : `<span class="lit-ice">Cut a</span> <span class="lit-red">link</span>`}</div>
        ${(S.need || 1) > 1 ? `<div class="sub">Last vote was skipped, so the <b>${S.need}</b> with the most votes go.</div>` : ""}
        <div class="sub">${TM() ? `${esc(teamName(S.side))}, vote on the phone for the teammate you want out. The last one left plays the other team <b>1v1 for both pots</b>.` : `Vote on the phone for the player you want out. Only the last two play <b>1v1 for the pot</b>.`}</div>
        ${S.ballotsIn ? `<div class="votesin">${line().map((p, i) => `<i class="${i < S.ballotsIn ? "on" : ""}"></i>`).join("")}<span>${S.ballotsIn} of ${line().length} votes in</span></div>` : ""}
      </div></div>${podsHTML(null, {list: line()})}</div>`; break;
    case "reveal": {
      const ps = S.players.filter(p => (!p.out || p.id === S.elim) && p.name.trim() && (!TM() || p.team === S.side));
      if (S.skipped) { body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        <div class="kicker">No one leaves${TM() ? " " + esc(teamName(S.side)) : ""}</div>
        <div class="huge slam"><span class="lit-ice">Vote</span> <span class="lit-gold">skipped</span></div>
        <div class="sub">The chain holds for now. ${lastRound() ? "The top scorer plays the 1v1." : (n => `Next round's vote cuts <b>${n}</b> link${n === 1 ? "" : "s"}.`)(nextCuts(S.skip?.[skipKey()] || 0))}</div>
      </div></div>${podsHTML(null, {list: line()})}</div>`; break; }
      body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        <div class="kicker">${(S.cutN || 1) > 1 ? "And the next link to go" : "The chain breaks at"}</div>
        <svg class="openlink" viewBox="0 0 180 90" aria-hidden="true"><path d="M86 16H42a29 29 0 0 0 0 58h44" fill="none" stroke="#131313" stroke-width="13" stroke-linecap="round"/><path class="half" d="M94 16h30a29 29 0 0 1 0 58H94" fill="none" stroke="#B02A2F" stroke-width="13" stroke-linecap="round"/></svg><div class="huge lit-red slam late">${esc(pName(S.elim))}</div>
        <div class="sub">${TM() ? `Leave ${esc(teamName(S.side))}. ${line().length === 1 ? `<b>${esc(line()[0].name)}</b> plays the 1v1.` : `${line().length} remain on the team.`}` : `Leave the line. ${active().length === 2 ? "The last two play 1v1 for the pot." : `${active().length} remain.`}`}</div>
      </div></div>${podsHTML(null, {list: ps, tally: !!S.settings.showTally, hit: S.elim})}</div>`; break;
    }
    case "finalIntro": {
      const [a, b] = S.final.p;
      body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        <div class="kicker">Playing for ${TM() ? "both pots · " : ""}${esc(fmt(S.total))}</div>
        <div class="huge slam"><span class="lit-ice">1</span><span class="lit-cyan">v</span><span class="lit-ice">1</span></div>
        <div class="versus">${[a, b].map(id => `<div class="huge lit-ice">${esc(fName(id))}${TM() ? `<small class="tname-${id[1]}">${esc(pName(id))}</small>` : ""}</div>`).join("<em>vs</em>")}</div>
        <div class="sub">${FINAL_Q} questions each${TM() ? ", no help from teammates" : ""}. ${S.final.p.some(fLead) ? `${esc(pName(S.final.p.find(fLead)))} banked more, so ${esc(fName(S.final.p.find(fLead)))} <b>starts one ahead</b>.` : `Most right takes ${TM() ? "both pots" : "the pot"}.`} Level after ${FINAL_Q}? <b>Sudden death.</b></div>
      </div></div></div>`; break;
    }
    case "final": {
      const fz = S.final; const marks = JSON.stringify(fz.m);
      const prevM = lastMarks ? JSON.parse(lastMarks) : null; lastMarks = marks;
      const rows = fz.p.map(id => `<div class="row ${id === fz.turn ? "cur" : ""}"><div class="n ${id === fz.turn ? "lit-cyan" : "lit-ice"}">${esc(fName(id))}${TM() ? `<small class="tname-${id[1]}">${esc(pName(id))}</small>` : ""}</div><div class="lamps">${fLead(id) ? `<span class="lamp lead">+1</span>` : ""}${Array.from({length: Math.max(FINAL_Q, fz.m[id].length + (fz.sd ? 1 : 0))}, (_, i) => { const v = fz.m[id][i]; const isNewLamp = prevM && v !== undefined && (prevM[id] || []).length === i; return `<span class="lamp ${v === true ? "y" : v === false ? "n" : ""} ${isNewLamp ? "new" : ""}">${v === true ? "✓" : v === false ? "✕" : ""}</span>`; }).join("")}</div></div>`).join("");
      body = `<div class="stage full"><div class="main">
        <div class="topline"><div class="rtag"><small>${fz.sd ? "Sudden death" : "1v1"}</small><b class="lit-ice">For <span class="lit-gold">${esc(fmt(S.total))}</span></b></div></div>
        <div class="h2h">${rows}</div>
        ${qbarHTML(S.q, fName(fz.turn) + " · " + (CATS[S.q?.c]?.[0] || ""), qChanged || hold.revealed, hold.held)}
      </div></div>`;
      if (fresh) { overlay = flashHTML(f); shake = isNew && f.k === "wrong"; }
      break;
    }
    case "winner":
      body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        <div class="kicker">${TM() ? "The winning team" : "Unbroken"}</div>
        <div class="huge lit-gold slam" style="font-size:calc(var(--u)*${Math.min(14, 14 * 9 / Math.max(9, pName(S.winner).length)).toFixed(2)})">${esc(pName(S.winner))}</div>
        <div class="sub">${TM() ? `${fPlayer(S.winner) ? `<b>${esc(fName(S.winner))}</b> won the 1v1. ` : ""}They take both pots, <b>${esc(fmt(S.total))}</b>.` : `takes the pot of <b>${esc(fmt(S.total))}</b>.`}${S.series?.games > 1 ? ` That's <b>${S.series.p?.[S.winner]?.w || 1}</b> win${(S.series.p?.[S.winner]?.w || 1) === 1 ? "" : "s"} tonight after ${S.series.games} games.` : ""}</div>
      </div></div>${S.series?.games > 1 ? `<div class="pods">${seriesRows().slice(0, 6).map(r => `<div class="pod ${r.id === S.winner ? "cur" : ""}"><span class="ledwin tal"><b class="led gold">${r.w}</b></span><div class="plate"><span>${esc(r.name)}</span></div><div class="base"></div></div>`).join("")}</div>` : ""}</div>`; break;
  }
  if (S.phase !== "final") lastMarks = "";
  const nag = !AU.on ? `<button class="sound-nag" id="sfx2">Click anywhere to turn on sound</button>` : "";
  app.innerHTML = `<div class="scr grain ${phaseChanged ? "enter" : ""} ${S.phase === "winner" ? "party" : ""}">${SET}${body}${overlay}${phaseChanged && prevPhase !== null ? '<div class="wipe"></div>' : ""}${nag}${screenCtrl()}</div>`;
  if (shake) $(".stage")?.classList.add("shake");
  if (S.phase === "winner") { if (phaseChanged) FX.confetti(); } else FX.stopConfetti();
  if (S.phase === "roundEnd" && phaseChanged) countUp($("#countup"));
  if (isNew) requestAnimationFrame(() => fxFor(f));
  if (isNew && f.k === "bank") { $("#bankbox")?.classList.add("pulse"); countUp($("#rb"), S.rb - (f.amt || 0), S.rb); }
  if (fresh && (f.k === "wrong" || f.k === "pass" || f.k === "bank")) setTimeout(() => { if (S.flash === f && VIEW() === "screen") { const lk = $(".links"); if (lk) lk.innerHTML = chainSVG(false); } }, 1400);
  frame(true);
}
function countUp(el, from = 0, to) {
  if (!el) return; to = to ?? +el.dataset.to; const t0 = performance.now(), d = 900;
  const step = t => { const k = Math.min(1, (t - t0) / d), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); el.textContent = fmt(v); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function centerOf(el) { if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height}; }
function fxFor(f) {
  if (f.k === "correct") {
    const c = centerOf($(".rk.forge")) || centerOf($(".lamp.new")); if (c) FX.burst(c.x, c.y, {n: 46, colors: ["#131313", "#D5ACFF", "#A47CE6", "#2050C8"], speed: 7, spread: c.w / 2});
  } else if (f.k === "wrong" || f.k === "pass") {
    document.querySelectorAll(".rk.snap").forEach(g => { const c = centerOf(g); if (c) FX.burst(c.x, c.y, {n: 14, colors: ["#B02A2F", "#E0615F", "#D5ACFF"], speed: 5, spread: c.w / 2, grav: .35, shard: true}); });
    const lamp = centerOf($(".lamp.new")); if (lamp) FX.burst(lamp.x, lamp.y, {n: 26, colors: ["#B02A2F", "#E0615F"], speed: 6});
  } else if (f.k === "bank") {
    const v = centerOf($("#bankbox"));
    document.querySelectorAll(".rk.sink").forEach((g, i) => { const c = centerOf(g); if (c && v) FX.stream(c.x, c.y, v.x, v.y, {n: 10, delay: i * 40, colors: ["#E0A92E", "#EFCB57", "#131313"]}); });
  }
}

/* ---------- particles ---------- */
const FX = (() => {
  let cv = null, cx = null, parts = [], raf = 0, confettiOn = false, dpr = 1;
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function ensure() {
    if (cv && cv.isConnected) return true;
    cv = document.createElement("canvas"); cv.id = "fx"; document.body.append(cv); cx = cv.getContext("2d"); size(); return !!cx;
  }
  function size() { if (!cv) return; dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  addEventListener("resize", size);
  function confettiPiece() {
    const cols = SEASON.confetti;
    return {kind: "link", x: Math.random() * cv.width, y: -30 * dpr, vx: (Math.random() - .5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr, grav: .02 * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .12, s: (10 + Math.random() * 16) * dpr, col: cols[Math.floor(Math.random() * cols.length)], life: 600};
  }
  function loop() {
    raf = 0; if (!cx) return;
    cx.clearRect(0, 0, cv.width, cv.height);
    if (confettiOn && parts.length < 220) for (let i = 0; i < 3; i++) parts.push(confettiPiece());
    const t = performance.now();
    parts = parts.filter(p => {
      if (p.start && t < p.start) return true;
      p.life -= 1; if (p.life <= 0) return false;
      if (p.target) { p.x += (p.target.x - p.x) * .12; p.y += (p.target.y - p.y) * .12; if (Math.abs(p.target.x - p.x) < 4 && Math.abs(p.target.y - p.y) < 4) return false; }
      else { p.vy += p.grav; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; }
      if (p.y > cv.height + 60) return false;
      cx.save(); cx.globalAlpha = Math.min(1, p.life / 30); cx.translate(p.x, p.y); cx.rotate(p.r);
      if (p.kind === "link") { cx.strokeStyle = p.col; cx.lineWidth = p.s * .22; const w = p.s, h = p.s * .6; cx.beginPath(); if (cx.roundRect) cx.roundRect(-w / 2, -h / 2, w, h, h / 2); else cx.rect(-w / 2, -h / 2, w, h); cx.stroke(); }
      else if (p.kind === "shard") { cx.fillStyle = p.col; cx.beginPath(); cx.moveTo(0, -p.s); cx.lineTo(p.s * .5, p.s * .6); cx.lineTo(-p.s * .5, p.s * .4); cx.closePath(); cx.fill(); }
      else { cx.fillStyle = p.col; cx.beginPath(); cx.arc(0, 0, p.s, 0, Math.PI * 2); cx.fill(); }
      cx.restore(); return true;
    });
    if (parts.length || confettiOn) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  return {
    burst(x, y, o = {}) {
      if (reduce() || !ensure()) return;
      for (let i = 0; i < (o.n || 30); i++) {
        const a = Math.random() * Math.PI * 2, sp = (o.speed || 6) * (.4 + Math.random()) * dpr;
        parts.push({kind: o.shard ? "shard" : "spark", x: (x + (Math.random() - .5) * (o.spread || 0)) * dpr, y: y * dpr, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2 * dpr, grav: (o.grav ?? .18) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .3, s: (o.shard ? 6 + Math.random() * 6 : 1.5 + Math.random() * 2.8) * dpr, col: o.colors[Math.floor(Math.random() * o.colors.length)], life: 50 + Math.random() * 40});
      }
      kick();
    },
    stream(x, y, tx, ty, o = {}) {
      if (reduce() || !ensure()) return;
      const t0 = performance.now();
      for (let i = 0; i < (o.n || 10); i++) parts.push({kind: "spark", start: t0 + (o.delay || 0) + i * 22, x: (x + (Math.random() - .5) * 40) * dpr, y: (y + (Math.random() - .5) * 20) * dpr, target: {x: (tx + (Math.random() - .5) * 60) * dpr, y: (ty + (Math.random() - .5) * 30) * dpr}, s: (2 + Math.random() * 2.5) * dpr, col: o.colors[Math.floor(Math.random() * o.colors.length)], life: 120, vx: 0, vy: 0, grav: 0, r: 0, vr: 0});
      kick();
    },
    confetti() { if (reduce() || !ensure()) return; confettiOn = true; kick(); },
    stopConfetti(now) { confettiOn = false; if (now) { parts = []; cx?.clearRect(0, 0, cv.width, cv.height); } },
    get count() { return parts.length; }
  };
})();

/* ---------- screen controls ---------- */
document.addEventListener("click", e => {
  if (VIEW() !== "screen") return;
  const b = e.target.closest("button");
  if (b?.id === "sfx") { if (AU.on) { AU.on = false; render(); } else soundOn(); return; }
  if (!AU.on && (!b || b.id === "sfx2")) soundOn();
});
function soundOn() { if (!audioInit()) return toast("This browser can't play sound."); AU.on = true; AU.ctx.resume?.(); SFX.correct(4); render(); }
document.addEventListener("keydown", e => { if (VIEW() !== "screen") return; const k = e.key.toLowerCase(); if (k === "m") $("#sfx")?.click(); });
let ctrlT; document.addEventListener("pointermove", () => { const c = $("#sctrl"); if (!c) return; c.classList.add("show"); clearTimeout(ctrlT); ctrlT = setTimeout(() => c.classList.remove("show"), 2500); });

/* ---------- sound: a small synth with reverb ---------- */
const AU = window.PARTY_AU ||= {ctx: null, master: null, verb: null, on: false}; // one sound system for every game
function audioInit() {
  if (AU.ctx) return AU.ctx;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  try {
    const ac = new C();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .2;
    const master = ac.createGain(); master.gain.value = .85; master.connect(comp); comp.connect(ac.destination);
    const verb = ac.createConvolver(); const n = Math.floor(ac.sampleRate * 2.4), buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    verb.buffer = buf; const vg = ac.createGain(); vg.gain.value = .32; verb.connect(vg); vg.connect(master);
    Object.assign(AU, {ctx: ac, master, verb}); return ac;
  } catch { return null; }
}
function tone({f = 440, type = "sine", at = 0, dur = .3, g = .2, a = .005, f2 = null, filt = null, wet = .25, detune = 0}) {
  const ac = AU.ctx; if (!AU.on || !ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); o.detune.value = detune;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let node = o;
  if (filt) { const fl = ac.createBiquadFilter(); fl.type = filt.type || "lowpass"; fl.frequency.setValueAtTime(filt.f, t); if (filt.f2) fl.frequency.exponentialRampToValueAtTime(filt.f2, t + dur); fl.Q.value = filt.q || .8; o.connect(fl); node = fl; }
  node.connect(v); v.connect(AU.master); if (wet) { const w = ac.createGain(); w.gain.value = wet; v.connect(w); w.connect(AU.verb); }
  o.start(t); o.stop(t + dur + .05);
}
function noise({at = 0, dur = .3, g = .3, filt = {type: "bandpass", f: 2000, q: 1}, wet = .2, curve = 3}) {
  const ac = AU.ctx; if (!AU.on || !ac) return;
  const t = ac.currentTime + at, n = Math.max(1, Math.floor(ac.sampleRate * dur)), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, curve);
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), v = ac.createGain();
  fl.type = filt.type; fl.frequency.setValueAtTime(filt.f, t); if (filt.f2) fl.frequency.exponentialRampToValueAtTime(filt.f2, t + dur); fl.Q.value = filt.q || 1;
  s.buffer = buf; v.gain.value = g; s.connect(fl); fl.connect(v); v.connect(AU.master); if (wet) { const w = ac.createGain(); w.gain.value = wet; v.connect(w); w.connect(AU.verb); }
  s.start(t);
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const SFX = {
  correct(level = 1) {
    const f = 523.25 * Math.pow(2, PENTA[Math.max(0, Math.min(level, PENTA.length - 1))] / 12);
    tone({f, dur: 1.1, g: .2, wet: .35}); tone({f: f * 2.76, dur: .5, g: .05, wet: .3}); tone({f: f * 2, type: "triangle", dur: .4, g: .06});
    tone({f: f * 1.5, at: .08, dur: 1, g: .14, wet: .4}); tone({f: f * 2, at: .16, dur: .9, g: .08, wet: .45});
    noise({dur: .25, g: .06, filt: {type: "highpass", f: 7000}, wet: .4});
  },
  wrong() {
    noise({dur: .22, g: .5, filt: {type: "bandpass", f: 3200, q: 9}, wet: .3, curve: 4});
    noise({dur: .6, g: .35, filt: {type: "lowpass", f: 900, f2: 120}, wet: .2});
    tone({f: 233, f2: 70, type: "sawtooth", dur: .8, g: .12, filt: {f: 2600, f2: 220}, detune: -14});
    tone({f: 220, f2: 66, type: "sawtooth", dur: .8, g: .12, filt: {f: 2600, f2: 220}, detune: 14});
    tone({f: 60, f2: 38, dur: .6, g: .4, wet: 0});
  },
  bank() {
    [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => tone({f, at: i * .045, dur: .7, g: .1, wet: .45}));
    noise({at: .05, dur: .7, g: .08, filt: {type: "highpass", f: 6500}, wet: .5});
    tone({f: 98, f2: 49, dur: .45, g: .45, wet: 0}); tone({f: 196, type: "triangle", dur: .3, g: .08});
  },
  sting() {
    noise({dur: .55, g: .2, filt: {type: "bandpass", f: 300, f2: 4000, q: 1.4}, wet: .3, curve: .8});
    [130.8, 196, 261.6, 329.6, 392].forEach(f => tone({f, at: .5, type: "sawtooth", dur: 1.6, g: .05, filt: {f: 4000, f2: 600}, wet: .45}));
    tone({f: 65, at: .5, dur: .9, g: .5, f2: 40, wet: 0}); noise({at: .5, dur: .5, g: .18, filt: {type: "lowpass", f: 3000}, wet: .4});
  },
  whoosh() { noise({dur: .6, g: .16, filt: {type: "bandpass", f: 500, f2: 3200, q: 1.2}, wet: .35, curve: .9}); },
  tick(sec) { const hi = sec <= 5; tone({f: hi ? 1760 : 1320, dur: .06, g: hi ? .16 : .1, wet: .1}); tone({f: hi ? 880 : 660, dur: .09, g: .06, wet: 0}); if (hi) tone({f: 55, dur: .18, g: .35, wet: 0}); },
  buzzer() { [110, 116.5, 164.8, 220].forEach(f => tone({f, type: "sawtooth", dur: 1.3, g: .08, filt: {f: 2200, f2: 500}, wet: .3})); tone({f: 55, dur: 1.2, g: .4, wet: 0}); },
  drumroll() {
    for (let i = 0; i < 26; i++) { const t = 1.8 * Math.pow(i / 26, .8); noise({at: t, dur: .08, g: .1 + i * .008, filt: {type: "bandpass", f: 1800, q: .8}, wet: .2}); }
    tone({f: 70, f2: 32, at: 1.9, dur: 1.6, g: .55, wet: .2}); noise({at: 1.9, dur: 1.2, g: .3, filt: {type: "lowpass", f: 2400, f2: 200}, wet: .5, curve: 1.6});
    [146.8, 174.6, 220].forEach(f => tone({f, at: 1.9, type: "sawtooth", dur: 2.2, g: .05, filt: {f: 1400, f2: 300}, wet: .5}));
  },
  riser() { tone({f: 110, f2: 880, type: "sawtooth", dur: 1.9, g: .06, filt: {f: 400, f2: 5000}, wet: .4}); noise({dur: 1.9, g: .1, filt: {type: "bandpass", f: 400, f2: 6000, q: 1}, wet: .4, curve: .3}); tone({f: 55, at: 1.9, dur: 1.2, g: .5, wet: .2}); },
  fanfare() {
    const ch = [[523.3, 659.3, 784], [587.3, 740, 880], [659.3, 830.6, 987.8], [784, 987.8, 1174.7, 1568]];
    ch.forEach((c, i) => c.forEach(f => tone({f, at: i * .2, type: "sawtooth", dur: i === 3 ? 2.4 : .5, g: .05, filt: {f: 3500, f2: 1500}, wet: .5})));
    [1568, 1975.5, 2349.3, 3136].forEach((f, i) => tone({f, at: .8 + i * .07, dur: 1.4, g: .06, wet: .6}));
    tone({f: 65.4, at: .6, dur: 1.5, g: .5, wet: .2}); noise({at: .6, dur: 1.2, g: .12, filt: {type: "highpass", f: 5000}, wet: .6, curve: 1.5});
  },
  thump() { tone({f: 80, f2: 45, dur: .5, g: .45, wet: .15}); noise({dur: .3, g: .1, filt: {type: "lowpass", f: 1500}, wet: .3}); }
};
function playFlash(f) {
  if (!AU.on) return;
  if (f.k === "correct") SFX.correct(S.phase === "final" ? 6 : (f.chain || 1));
  else if (f.k === "wrong" || f.k === "pass") SFX.wrong();
  else if (f.k === "bank") SFX.bank();
}
function phaseSound() {
  if (!AU.on) return;
  ({intro: SFX.sting, round: SFX.whoosh, vote: () => { SFX.whoosh(); SFX.thump(); }, reveal: SFX.drumroll, finalIntro: SFX.riser, final: SFX.whoosh, winner: SFX.fanfare, lobby: SFX.whoosh,
    roundEnd: () => { if (S.endReason === "manual") SFX.thump(); }}[S.phase] || (() => {}))();
}

/* ---------- clocks ---------- */
function frame(once) {
  const v = VIEW();
  if (S.phase === "round") {
    const t = timeLeft();
    if (v === "host") {
      const el = $("#htime"); if (el) el.textContent = mmss(t);
      $("#hclock")?.classList.toggle("low", t <= 10000);
      if (S.timer.running && t <= 0 && once !== true) act("finishRound", "time");
    } else if (v === "screen") {
      const el = $("#stime"); if (el) el.textContent = mmss(t);
      const segs = $("#segs");
      if (segs) { const on = Math.ceil(30 * Math.max(0, Math.min(1, t / (roundSec() * 1000)))); if (segs.dataset.on !== String(on)) { segs.dataset.on = on; [...segs.children].forEach((c, i) => c.className = i < on ? "on" : ""); } }
      const tw = $("#stimer"); if (tw) { tw.classList.toggle("low", t <= 10000 && S.timer.running); tw.classList.toggle("paused", !S.timer.running); }
    }
  }
  if (once !== true) requestAnimationFrame(frame);
}

document.addEventListener("touchstart", () => {}, {passive: true}); // lets iPad Safari show pressed buttons

document.addEventListener("click", async e => {
  const b = e.target.closest?.("[data-recover]"); if (!b) return;
  const k = b.dataset.recover;
  if (k === "local" || k === "fresh") { try { Object.keys(localStorage).filter(x => x.startsWith("btc-")).forEach(x => localStorage.removeItem(x)); } catch {} }
  if (k === "fresh") { const f = freshState(); f.rev = Date.now(); S = f; try { await commit(); } catch {} }
  location.reload();
});

/* ---------- wake lock ---------- */
let wl = null;
async function wake() { try { if (VIEW() && document.visibilityState === "visible" && !wl) { wl = await navigator.wakeLock?.request("screen"); wl?.addEventListener("release", () => wl = null); } } catch {} }
document.addEventListener("visibilitychange", wake);

/* ---------- boot ---------- */
let connectedFor = null;
async function boot() {
  const v = VIEW();
  if (v === "host") { Played.get(LS_HIST).forEach(id => used.add(id)); const g = lsGet(LS_GEN); if (Array.isArray(g)) mergeGenerated(g); }
  render(); wake();
  if (v === "host" && !qLoaded) loadQuestions().then(() => { if (VIEW() === "host" && S.phase === "lobby") render(); });
  if (connectedFor === null && (v === "host" || v === "screen" || v === "booth")) { connectedFor = v; connect(v); }
}
if (window.LOCAL_TEST) window.__btc = {get S() { return S; }, act, undo: doUndo, get undoLen() { return undo.length; }, get used() { return used.size; }, get fx() { return FX.count; }};
requestAnimationFrame(frame);
// Backup for the round-end check: animation frames stop when a tab is hidden or minimised, timers keep going.
setInterval(() => {
  if (VIEW() === "host" && S.phase === "round" && S.timer.running && timeLeft() <= 0) act("finishRound", "time");
  if (S.phase === "round" && document.visibilityState === "visible") frame(true);
}, 400);
return {
  played: () => Played.get(LS_HIST).length, forget() { used.clear(); Played.set(LS_HIST, []); Hub.db().then(d => d?.doc("meta/history").set({used: []})).catch(e => console.warn(e)); },
  seats: phoneSeats, lobby: () => S.phase === "lobby", addSeat: phoneAdd, card: phoneCard, input: phoneVote, undo: phoneUndo, cheer: () => ["roundEnd", "reveal", "finalIntro", "winner"].includes(S.phase), pickTeam: phonePick,
  show(v) { curView = v; lastPhase = null; fixOpen = false; boot(); },
  hide() { if (curView === "host" && S.phase === "round" && S.timer.running) act("toggleClock"); curView = ""; app.innerHTML = ""; FX.stopConfetti(true); },
  render,
  clock: () => S.phase === "round" && S.timer.running ? {key: "ll" + S.round + S.side, left: timeLeft()} : null,
  timedOut: () => S.phase === "roundEnd" && S.endReason === "time",
  result() { // for the night's leaderboard: the winner, then the other finalist, then whoever lasted longest
    if (S.phase !== "winner" || !S.gid) return null; const tm = TM(), side = pById(S.winner)?.team || String(S.winner)[1];
    return {k: S.gid, team: tm, rows: S.players.filter(p => p.name.trim()).flatMap(p => (!tm && p.members ? p.members.split(",") : [p.name]).map(n => ({n: n.trim(), by: p.id, s: tm ? +(p.team === side) : p.id === S.winner ? 1e6 : p.out ? p.outRound || 1 : 1e5, w: {brain: Object.values(S.stats).reduce((n, r) => n + (r?.[p.id]?.c || 0), 0) + (S.final?.p || []).filter(id => fPlayer(id)?.id === p.id).flatMap(id => S.final.m?.[id] || []).filter(Boolean).length, out: +!!(p.out && p.voted)}})))};
  },
  resume: () => S.phase !== "lobby" && S.phase !== "winner"
};
})();
// Missing Links and Hive Mind share this code but each keeps its own saved game.
const makeTeamGame = KIND => {
"use strict";
const SLOT = KIND === "hive" ? "hive" : "gn";
/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const normKey = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const uid = () => Math.random().toString(36).slice(2, 9);
const now = () => Date.now();
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let toastT;
function toast(msg, ms = 3200) {
  let t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms);
}

/* ---------- particles ---------- */
const FX = (() => {
  let cv = null, cx = null, parts = [], raf = 0, confettiOn = false, dpr = 1;
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function ensure() {
    if (cv && cv.isConnected) return true;
    cv = document.createElement("canvas"); cv.id = "fx"; document.body.append(cv); cx = cv.getContext("2d"); size(); return !!cx;
  }
  function size() { if (!cv) return; dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  addEventListener("resize", size);
  function confettiPiece() {
    const cols = SEASON.confetti;
    return {kind: "link", x: Math.random() * cv.width, y: -30 * dpr, vx: (Math.random() - .5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr, grav: .02 * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .12, s: (10 + Math.random() * 16) * dpr, col: cols[Math.floor(Math.random() * cols.length)], life: 600};
  }
  function loop() {
    raf = 0; if (!cx) return;
    cx.clearRect(0, 0, cv.width, cv.height);
    if (confettiOn && parts.length < 220) for (let i = 0; i < 3; i++) parts.push(confettiPiece());
    const t = performance.now();
    parts = parts.filter(p => {
      if (p.start && t < p.start) return true;
      p.life -= 1; if (p.life <= 0) return false;
      if (p.target) { p.x += (p.target.x - p.x) * .12; p.y += (p.target.y - p.y) * .12; if (Math.abs(p.target.x - p.x) < 4 && Math.abs(p.target.y - p.y) < 4) return false; }
      else { p.vy += p.grav; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; }
      if (p.y > cv.height + 60) return false;
      cx.save(); cx.globalAlpha = Math.min(1, p.life / 30); cx.translate(p.x, p.y); cx.rotate(p.r);
      if (p.kind === "link") { cx.strokeStyle = p.col; cx.lineWidth = p.s * .22; const w = p.s, h = p.s * .6; cx.beginPath(); if (cx.roundRect) cx.roundRect(-w / 2, -h / 2, w, h, h / 2); else cx.rect(-w / 2, -h / 2, w, h); cx.stroke(); }
      else if (p.kind === "shard") { cx.fillStyle = p.col; cx.beginPath(); cx.moveTo(0, -p.s); cx.lineTo(p.s * .5, p.s * .6); cx.lineTo(-p.s * .5, p.s * .4); cx.closePath(); cx.fill(); }
      else { cx.fillStyle = p.col; cx.beginPath(); cx.arc(0, 0, p.s, 0, Math.PI * 2); cx.fill(); }
      cx.restore(); return true;
    });
    if (parts.length || confettiOn) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  return {
    burst(x, y, o = {}) {
      if (reduce() || !ensure()) return;
      for (let i = 0; i < (o.n || 30); i++) {
        const a = Math.random() * Math.PI * 2, sp = (o.speed || 6) * (.4 + Math.random()) * dpr;
        parts.push({kind: o.shard ? "shard" : "spark", x: (x + (Math.random() - .5) * (o.spread || 0)) * dpr, y: y * dpr, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2 * dpr, grav: (o.grav ?? .18) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .3, s: (o.shard ? 6 + Math.random() * 6 : 1.5 + Math.random() * 2.8) * dpr, col: o.colors[Math.floor(Math.random() * o.colors.length)], life: 50 + Math.random() * 40});
      }
      kick();
    },
    stream(x, y, tx, ty, o = {}) {
      if (reduce() || !ensure()) return;
      const t0 = performance.now();
      for (let i = 0; i < (o.n || 10); i++) parts.push({kind: "spark", start: t0 + (o.delay || 0) + i * 22, x: (x + (Math.random() - .5) * 40) * dpr, y: (y + (Math.random() - .5) * 20) * dpr, target: {x: (tx + (Math.random() - .5) * 60) * dpr, y: (ty + (Math.random() - .5) * 30) * dpr}, s: (2 + Math.random() * 2.5) * dpr, col: o.colors[Math.floor(Math.random() * o.colors.length)], life: 120, vx: 0, vy: 0, grav: 0, r: 0, vr: 0});
      kick();
    },
    confetti() { if (reduce() || !ensure()) return; confettiOn = true; kick(); },
    stopConfetti(now) { confettiOn = false; if (now) { parts = []; cx?.clearRect(0, 0, cv.width, cv.height); } },
    get count() { return parts.length; }
  };
})();

/* ---------- sound: a small synth with reverb ---------- */
const AU = window.PARTY_AU ||= {ctx: null, master: null, verb: null, on: false}; // one sound system for every game
function audioInit() {
  if (AU.ctx) return AU.ctx;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  try {
    const ac = new C();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .2;
    const master = ac.createGain(); master.gain.value = .85; master.connect(comp); comp.connect(ac.destination);
    const verb = ac.createConvolver(); const n = Math.floor(ac.sampleRate * 2.4), buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    verb.buffer = buf; const vg = ac.createGain(); vg.gain.value = .32; verb.connect(vg); vg.connect(master);
    Object.assign(AU, {ctx: ac, master, verb}); return ac;
  } catch { return null; }
}
function tone({f = 440, type = "sine", at = 0, dur = .3, g = .2, a = .005, f2 = null, filt = null, wet = .25, detune = 0}) {
  const ac = AU.ctx; if (!AU.on || !ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); o.detune.value = detune;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let node = o;
  if (filt) { const fl = ac.createBiquadFilter(); fl.type = filt.type || "lowpass"; fl.frequency.setValueAtTime(filt.f, t); if (filt.f2) fl.frequency.exponentialRampToValueAtTime(filt.f2, t + dur); fl.Q.value = filt.q || .8; o.connect(fl); node = fl; }
  node.connect(v); v.connect(AU.master); if (wet) { const w = ac.createGain(); w.gain.value = wet; v.connect(w); w.connect(AU.verb); }
  o.start(t); o.stop(t + dur + .05);
}
function noise({at = 0, dur = .3, g = .3, filt = {type: "bandpass", f: 2000, q: 1}, wet = .2, curve = 3}) {
  const ac = AU.ctx; if (!AU.on || !ac) return;
  const t = ac.currentTime + at, n = Math.max(1, Math.floor(ac.sampleRate * dur)), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, curve);
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), v = ac.createGain();
  fl.type = filt.type; fl.frequency.setValueAtTime(filt.f, t); if (filt.f2) fl.frequency.exponentialRampToValueAtTime(filt.f2, t + dur); fl.Q.value = filt.q || 1;
  s.buffer = buf; v.gain.value = g; s.connect(fl); fl.connect(v); v.connect(AU.master); if (wet) { const w = ac.createGain(); w.gain.value = wet; v.connect(w); w.connect(AU.verb); }
  s.start(t);
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const SFX = {
  correct(level = 1) {
    const f = 523.25 * Math.pow(2, PENTA[Math.max(0, Math.min(level, PENTA.length - 1))] / 12);
    tone({f, dur: 1.1, g: .2, wet: .35}); tone({f: f * 2.76, dur: .5, g: .05, wet: .3}); tone({f: f * 2, type: "triangle", dur: .4, g: .06});
    tone({f: f * 1.5, at: .08, dur: 1, g: .14, wet: .4}); tone({f: f * 2, at: .16, dur: .9, g: .08, wet: .45});
    noise({dur: .25, g: .06, filt: {type: "highpass", f: 7000}, wet: .4});
  },
  wrong() {
    noise({dur: .22, g: .5, filt: {type: "bandpass", f: 3200, q: 9}, wet: .3, curve: 4});
    noise({dur: .6, g: .35, filt: {type: "lowpass", f: 900, f2: 120}, wet: .2});
    tone({f: 233, f2: 70, type: "sawtooth", dur: .8, g: .12, filt: {f: 2600, f2: 220}, detune: -14});
    tone({f: 220, f2: 66, type: "sawtooth", dur: .8, g: .12, filt: {f: 2600, f2: 220}, detune: 14});
    tone({f: 60, f2: 38, dur: .6, g: .4, wet: 0});
  },
  bank() {
    [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => tone({f, at: i * .045, dur: .7, g: .1, wet: .45}));
    noise({at: .05, dur: .7, g: .08, filt: {type: "highpass", f: 6500}, wet: .5});
    tone({f: 98, f2: 49, dur: .45, g: .45, wet: 0}); tone({f: 196, type: "triangle", dur: .3, g: .08});
  },
  sting() {
    noise({dur: .55, g: .2, filt: {type: "bandpass", f: 300, f2: 4000, q: 1.4}, wet: .3, curve: .8});
    [130.8, 196, 261.6, 329.6, 392].forEach(f => tone({f, at: .5, type: "sawtooth", dur: 1.6, g: .05, filt: {f: 4000, f2: 600}, wet: .45}));
    tone({f: 65, at: .5, dur: .9, g: .5, f2: 40, wet: 0}); noise({at: .5, dur: .5, g: .18, filt: {type: "lowpass", f: 3000}, wet: .4});
  },
  whoosh() { noise({dur: .6, g: .16, filt: {type: "bandpass", f: 500, f2: 3200, q: 1.2}, wet: .35, curve: .9}); },
  tick(sec) { const hi = sec <= 5; tone({f: hi ? 1760 : 1320, dur: .06, g: hi ? .16 : .1, wet: .1}); tone({f: hi ? 880 : 660, dur: .09, g: .06, wet: 0}); if (hi) tone({f: 55, dur: .18, g: .35, wet: 0}); },
  buzzer() { [110, 116.5, 164.8, 220].forEach(f => tone({f, type: "sawtooth", dur: 1.3, g: .08, filt: {f: 2200, f2: 500}, wet: .3})); tone({f: 55, dur: 1.2, g: .4, wet: 0}); },
  drumroll() {
    for (let i = 0; i < 26; i++) { const t = 1.8 * Math.pow(i / 26, .8); noise({at: t, dur: .08, g: .1 + i * .008, filt: {type: "bandpass", f: 1800, q: .8}, wet: .2}); }
    tone({f: 70, f2: 32, at: 1.9, dur: 1.6, g: .55, wet: .2}); noise({at: 1.9, dur: 1.2, g: .3, filt: {type: "lowpass", f: 2400, f2: 200}, wet: .5, curve: 1.6});
    [146.8, 174.6, 220].forEach(f => tone({f, at: 1.9, type: "sawtooth", dur: 2.2, g: .05, filt: {f: 1400, f2: 300}, wet: .5}));
  },
  riser() { tone({f: 110, f2: 880, type: "sawtooth", dur: 1.9, g: .06, filt: {f: 400, f2: 5000}, wet: .4}); noise({dur: 1.9, g: .1, filt: {type: "bandpass", f: 400, f2: 6000, q: 1}, wet: .4, curve: .3}); tone({f: 55, at: 1.9, dur: 1.2, g: .5, wet: .2}); },
  fanfare() {
    const ch = [[523.3, 659.3, 784], [587.3, 740, 880], [659.3, 830.6, 987.8], [784, 987.8, 1174.7, 1568]];
    ch.forEach((c, i) => c.forEach(f => tone({f, at: i * .2, type: "sawtooth", dur: i === 3 ? 2.4 : .5, g: .05, filt: {f: 3500, f2: 1500}, wet: .5})));
    [1568, 1975.5, 2349.3, 3136].forEach((f, i) => tone({f, at: .8 + i * .07, dur: 1.4, g: .06, wet: .6}));
    tone({f: 65.4, at: .6, dur: 1.5, g: .5, wet: .2}); noise({at: .6, dur: 1.2, g: .12, filt: {type: "highpass", f: 5000}, wet: .6, curve: 1.5});
  },
  thump() { tone({f: 80, f2: 45, dur: .5, g: .45, wet: .15}); noise({dur: .3, g: .1, filt: {type: "lowpass", f: 1500}, wet: .3}); }
};
SFX.flip = () => { tone({f: 1400, dur: .08, g: .08, wet: .15}); tone({f: 2100, at: .03, dur: .06, g: .05, wet: .1}); };
SFX.ding = () => { tone({f: 1046.5, dur: 1.2, g: .2, wet: .4}); tone({f: 1568, dur: 1, g: .12, wet: .45}); tone({f: 2093, at: .05, dur: .8, g: .06, wet: .5}); tone({f: 130.8, dur: .5, g: .3, wet: 0}); };
SFX.strike = () => { [98, 103.8, 146.8].forEach(f => tone({f, type: "square", dur: .75, g: .09, filt: {f: 1800, f2: 700}, wet: .2})); tone({f: 55, dur: .5, g: .4, wet: 0}); noise({dur: .3, g: .25, filt: {type: "lowpass", f: 800}, wet: .2}); };
/* ---------- screen controls ---------- */
document.addEventListener("click", e => {
  if (VIEW() !== "screen") return;
  const b = e.target.closest("button");
  if (b?.id === "sfx") { if (AU.on) { AU.on = false; render(); } else soundOn(); return; }
  if (!AU.on && (!b || b.id === "sfx2")) soundOn();
});
function soundOn() { if (!audioInit()) return toast("This browser can't play sound."); AU.on = true; AU.ctx.resume?.(); SFX.correct(4); render(); }
document.addEventListener("keydown", e => { if (VIEW() !== "screen") return; const k = e.key.toLowerCase(); if (k === "m") $("#sfx")?.click(); });
let ctrlT; document.addEventListener("pointermove", () => { const c = $("#sctrl"); if (!c) return; c.classList.add("show"); clearTimeout(ctrlT); ctrlT = setTimeout(() => c.classList.remove("show"), 2500); });

document.addEventListener("click", async e => {
  const b = e.target.closest?.("[data-recover]"); if (!b) return;
  const k = b.dataset.recover;
  if (k === "local" || k === "fresh") { try { Object.keys(localStorage).filter(x => x.startsWith(SLOT + "-")).forEach(x => localStorage.removeItem(x)); } catch {} }
  if (k === "fresh") { const f = freshState(); f.rev = Date.now(); S = f; try { await commit(); } catch {} }
  location.reload();
});

/* ---------- wake lock ---------- */
let wl = null;
async function wake() { try { if (VIEW() && document.visibilityState === "visible" && !wl) { wl = await navigator.wakeLock?.request("screen"); wl?.addEventListener("release", () => wl = null); } } catch {} }
document.addEventListener("visibilitychange", wake);


/* ================= Game Night: state ================= */
const LS_KEY = SLOT + "-state-v1", LS_UNDO = SLOT + "-undo-v1", LS_USED = SLOT + "-used-v1", LS_GEN = SLOT + "-gen-v1";

const HIVE_PRESETS = {short: {name: "3 boards · ×1 ×2 ×3", m: [1, 2, 3]}, std: {name: "4 boards · ×1 ×1 ×2 ×3", m: [1, 1, 2, 3]}, long: {name: "6 boards · ×1 ×1 ×1 ×2 ×2 ×3", m: [1, 1, 1, 2, 2, 3]}, long8: {name: "8 boards · ×1 ×1 ×1 ×2 ×2 ×2 ×3 ×3", m: [1, 1, 1, 2, 2, 2, 3, 3]}, long12: {name: "12 boards · builds from ×1 to ×3", m: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]}, endless: {name: "Endless · ×1 ×1 ×2 ×3, repeating", m: [1, 1, 2, 3], endless: true}};
const GAMES = {links: "Missing Links", hive: "Hive Mind"};
function freshState(keep) {
  return {
    rev: keep?.rev || 0, phase: "lobby", game: keep?.game || null,
    teams: (keep?.teams || [{id: "A", name: "Team Blue", members: ""}, {id: "B", name: "Team Coral", members: ""}]).map(t => ({...t, score: 0})),
    settings: keep?.settings || {linkRounds: 3, autoFirst: true, autoOnWrong: true, linkSec: 20, hive: "std"},
    L: null, H: null, flash: null, winner: null,
    match: keep?.match || {A: 0, B: 0, games: []}
  };
}
function sane(s) {
  if (!(s && typeof s === "object" && s.phase && Array.isArray(s.teams) && s.teams.length === 2)) return null;
  s = window.scrub(s);
  // Repair saved games from older versions so a missing field can never break drawing.
  const d = freshState();
  s.teams = s.teams.map((t, i) => ({...d.teams[i], ...(t && typeof t === "object" ? t : {}), id: i ? "B" : "A", name: typeof t?.name === "string" && t.name ? t.name : d.teams[i].name, members: typeof t?.members === "string" ? t.members : "", score: Number.isFinite(+t?.score) ? +t.score : 0}));
  s.settings = {...d.settings, ...(s.settings && typeof s.settings === "object" ? s.settings : {})};
  if (!HIVE_PRESETS[s.settings.hive]) s.settings.hive = "std";
  if (!s.match || typeof s.match !== "object" || !Array.isArray(s.match.games)) s.match = {A: 0, B: 0, games: []};
  if (s.phase === "links" && !(s.L && s.L.ladder && Array.isArray(s.L.rev))) s.phase = "lobby";
  if (s.phase === "hive" && !(s.H && s.H.board && Array.isArray(s.H.shown))) s.phase = "lobby";
  return s;
}
let S = sane(lsGet(LS_KEY)) || freshState();
const team = id => S.teams.find(t => t.id === id) || S.teams[0];
const other = id => id === "A" ? "B" : "A";
const membersOf = id => (team(id)?.members || "").split(",").map(x => x.trim()).filter(Boolean);
const teamWith = name => S.teams.find(t => membersOf(t.id).some(n => n.toLowerCase() === name.toLowerCase()))?.id || null;
const canPick = name => S.phase === "lobby" || (S.phase !== "over" && !teamWith(name)); // no switching once it starts, but a late arrival can still pick
const buzzKey = () => S.H.bk || S.H.board.id; // a game saved before the buzzers has no key
const canBuzz = name => { const H = S.H, t = teamWith(name); return S.phase === "hive" && H.sub === "faceoff" && !H.buzz && !!t && !H.out?.includes(t); };
const tName = id => team(id)?.name || id;
const hPreset = () => HIVE_PRESETS[S.settings.hive] || HIVE_PRESETS.std;
const hMult = () => hPreset().m;
const hTotal = () => hPreset().endless ? 0 : hMult().length;
const mult = () => (S.H?.extra && !hPreset().endless) ? hMult()[hMult().length - 1] : (hMult()[((S.H?.round || 1) - 1) % hMult().length] || 1);
const lTotal = () => +S.settings.linkRounds ? +S.settings.linkRounds + (S.L?.extra || 0) : 0;
const ofTotal = (n, tot) => tot ? `${n} of ${tot}` : `${n}`;

/* ================= content ================= */
let LADDERS = [], BOARDS = [], GEN = {L: [], H: []}, used = new Set(), loaded = false;
const allL = () => LADDERS.concat(GEN.L), allH = () => BOARDS.concat(GEN.H);
async function loadContent() {
  try {
    const [l, b] = await Promise.all([fetch("ladders.json").then(r => r.json()), fetch("boards.json").then(r => r.json())]);
    LADDERS = l.map(w => ({id: "l" + hash(w.join("-")), w}));
    BOARDS = b.map(x => ({id: "h" + hash(normKey(x.q)), q: x.q, a: x.a}));
  } catch { toast("Couldn't load the built-in puzzles. Use the Claude buttons in setup to make some."); }
  loaded = true;
}
function pickFrom(list, cur) {
  used = new Set(Played.get(LS_USED));
  let av = list.filter(x => !used.has(x.id) && x.id !== cur);
  if (!av.length) { const ids = new Set(list.map(x => x.id)), old = [...used].filter(id => ids.has(id)); old.slice(0, Math.ceil(old.length / 2)).forEach(id => used.delete(id)); av = list.filter(x => !used.has(x.id) && x.id !== cur); if (av.length) toast("You've played all of these, so they'll start repeating. Ask Claude for more in setup.", 5000); }
  if (!av.length) return null;
  const x = av[Math.floor(Math.random() * av.length)]; used.add(x.id); saveUsed(); return x;
}
function mergeGen(g) {
  const seen = new Set(allL().map(x => x.id).concat(allH().map(x => x.id)));
  for (const x of g?.L || []) if (x?.id && Array.isArray(x.w) && !seen.has(x.id)) { GEN.L.push({id: x.id, w: x.w.map(String)}); seen.add(x.id); }
  for (const x of g?.H || []) if (x?.id && x.q && Array.isArray(x.a) && !seen.has(x.id)) { GEN.H.push({id: x.id, q: String(x.q), a: x.a.filter(Array.isArray).map(y => [String(y[0]), +y[1] || 0])}); seen.add(x.id); }
}

/* ================= sync ================= */
let curView = ""; // "" while another game is on
const VIEW = () => curView;
let db = null, gameRef = null, usedRef = null, genRef = null, sampleApi = null;
let syncState = "local", bc = null, gotRemote = false;
try { bc = new BroadcastChannel("party-" + SLOT); } catch {}
function setSync(s) { syncState = s; const el = $("#sync"); if (el) el.outerHTML = syncChip(); }
function syncChip() {
  const m = {live: ["live", "Live sync"], local: ["warn", "Saved in this browser"], wait: ["warn", "Connecting…"], stale: ["warn", "Sync not reachable yet"], err: ["err", "Sync error"], ro: ["err", "Read-only: only the owner can host"]}[syncState] || ["warn", syncState];
  return `<span id="sync" class="chip ${m[0]}"><i></i>${m[1]}</span>`;
}
let writing = false, dirty = false;
async function commit() {
  lsSet(LS_KEY, S); try { bc?.postMessage({t: "state", s: S}); } catch {}
  if (!gameRef) return;
  dirty = true; if (writing) return; writing = true;
  while (dirty) { dirty = false; try { await gameRef.set(JSON.parse(JSON.stringify(S))); if (syncState !== "live") setSync("live"); } catch (e) { setSync(e?.code === "invalid_argument" ? "err" : "ro"); console.warn(e); } }
  writing = false;
}
let usedT;
function saveUsed() { Played.set(LS_USED, [...used]); if (!usedRef) return; clearTimeout(usedT); usedT = setTimeout(() => usedRef.set({ids: [...used].slice(-5000)}).catch(console.warn), 1500); }
async function saveGen() { lsSet(LS_GEN, GEN); if (genRef) { try { await genRef.set({L: GEN.L.slice(-400), H: GEN.H.slice(-400)}); } catch (e) { console.warn(e); } } }
function adopt(d) {
  if (!(d = sane(d))) return false;
  if (VIEW() === "screen" && d.rev === S.rev && JSON.stringify(d) === JSON.stringify(S)) return false;
  if (VIEW() !== "host" && (d.rev || 0) < (S.rev || 0) && (S.rev || 0) - (d.rev || 0) < 1e6) return false;
  S = d; lsSet(LS_KEY, S); return true;
}
async function connect(view) {
  const api = window.claude?.use ? window.claude : null;
  try { const user = api ? await api.use("user") : null; db = user && await user.isOwner() ? await api.use("db") : null; } catch { db = null; } // shared viewers play in their own browser and never touch the owner's game
  if (view === "host") { try { sampleApi = api ? await api.use("sample") : null; } catch { sampleApi = null; } }
  if (!db) { setSync("local"); return; }
  setSync("wait");
  const live = db.doc("games/" + SLOT); usedRef = db.doc("meta/" + SLOT + "-used"); genRef = db.doc("bank/" + SLOT);
  const stale = setTimeout(() => { if (!gotRemote) setSync("stale"); }, 10000);
  if (view === "host") {
    try { const u = await usedRef.get(); if (u.exists) (u.data().ids || []).concat(Played.get(LS_USED)).forEach(id => used.add(id)); Played.set(LS_USED, [...used]); } catch {}
    try { const g = await genRef.get(); if (g.exists) mergeGen(g.data()); } catch {}
  }
  let first = true;
  live.onSnapshot(snap => {
    if (!snap.metadata?.fromCache) { gotRemote = true; clearTimeout(stale); if (syncState !== "live" && syncState !== "ro") setSync("live"); }
    const raw = snap.data(), d = raw && JSON.parse(JSON.stringify(raw)); // snapshots are frozen; sane() edits what it is given
    if (view === "host") {
      if (first && snap.metadata?.fromCache) return; // never act, or write, on an unconfirmed copy
      gameRef = live;
      if (first) { first = false; if (sane(d) && (d.rev || 0) >= (S.rev || 0)) { adopt(d); render(); } else if (S.rev > 0 || !d) commit(); return; }
      if (sane(d) && (d.rev || 0) > (S.rev || 0) && !snap.metadata?.hasPendingWrites) { adopt(d); render(); }
    } else if (d) { if (adopt(d)) render(); }
  }, err => { clearTimeout(stale); setSync("err"); console.warn(err); });
}
if (bc) bc.onmessage = ev => { if (VIEW() !== "host" && ev.data?.t === "state") { if (adopt(ev.data.s)) render(); } };
window.addEventListener("storage", e => { if (e.key === LS_KEY && VIEW() !== "host") { const d = lsGet(LS_KEY); if (d && adopt(d)) render(); } });

/* ================= Claude-made puzzles ================= */
let genBusy = null;
async function genContent(kind) {
  if (genBusy) return; if (!sampleApi) return toast("Claude isn't available in this view, so the built-in puzzles are all there is.");
  genBusy = kind; render();
  try {
    if (kind === "L") {
      const avoid = allL().map(x => x.w.join(" ")).slice(-150).join("\n");
      const out = await sampleApi.json(`Write 12 brand-new word ladders for a party word game.
Each ladder is 7 single English words in capitals. Every pair of neighbouring words must make a very common compound word or two-word phrase when read in order. Example ladder: SNOW BALL ROOM SERVICE STATION WAGON WHEEL (snowball, ballroom, room service, service station, station wagon, wagon wheel).
Rules: every link must be one an ordinary adult recognises instantly; words 2 to 8 letters; no proper nouns or brand names; no word repeated inside a ladder; family friendly.
Do not reuse any of these ladders:
${avoid}
Reply with only a JSON array of arrays of strings.`, {modelTier: "default"});
      let n = 0; const seen = new Set(allL().map(x => x.id));
      for (const w of Array.isArray(out) ? out : []) {
        if (!Array.isArray(w) || w.length < 6 || w.length > 8) continue;
        const ww = w.map(x => String(x).toUpperCase().trim());
        if (!ww.every(x => /^[A-Z]{2,9}$/.test(x)) || new Set(ww).size !== ww.length) continue;
        const id = "l" + hash(ww.join("-")); if (seen.has(id)) continue; seen.add(id); GEN.L.push({id, w: ww}); n++;
      }
      toast(n ? `Claude added ${n} new word ladders.` : "Claude's ladders didn't pass the checks. Try again.");
    } else {
      const avoid = allH().map(x => x.q).slice(-200).join("\n");
      const out = await sampleApi.json(`Write 10 brand-new boards for a party game where two teams try to guess the most popular answers to a question put to 100 people.
For each board: one fun, family-friendly "Name a..." or "Name something..." question, and 6 short answers (1 to 3 words) with your best estimate of how many of 100 people would give each answer, highest first, adding up to between 85 and 100.
Do not reuse any of these questions:
${avoid}
Reply with only a JSON array like [{"q":"Name something you take to the beach","a":[["Towel",34],["Sunscreen",25],["Umbrella",12],["Snacks",10],["Book",8],["Bucket and spade",5]]}].`, {modelTier: "default"});
      let n = 0; const seen = new Set(allH().map(x => x.id));
      for (const b of Array.isArray(out) ? out : []) {
        if (!b || typeof b.q !== "string" || !Array.isArray(b.a)) continue;
        const a = b.a.filter(x => Array.isArray(x) && typeof x[0] === "string" && Number.isFinite(+x[1]) && +x[1] > 0).map(x => [x[0].trim().slice(0, 40), Math.round(+x[1])]).slice(0, 8);
        if (a.length < 4 || a.reduce((s, x) => s + x[1], 0) > 100) continue;
        const id = "h" + hash(normKey(b.q)); if (seen.has(id)) continue; seen.add(id); GEN.H.push({id, q: b.q.trim().slice(0, 160), a}); n++;
      }
      toast(n ? `Claude added ${n} new boards.` : "Claude's boards didn't pass the checks. Try again.");
    }
    await saveGen();
  } catch (e) {
    if (e?.code === "not_granted") { sampleApi = null; toast("Claude wasn't allowed for this page, so only the built-in puzzles are used."); }
    else if (e?.code === "rate_limited") toast("Claude is busy right now. Try again in a minute.");
    else toast("Claude's reply couldn't be read. Try again.");
  }
  genBusy = null; render();
}

/* ================= host actions ================= */
let undo = Array.isArray(lsGet(LS_UNDO)) ? lsGet(LS_UNDO) : [];
let lastTap = {fn: null, at: 0};
const GUARDED = new Set(["lCorrect", "lWrong", "nextLetter", "giveWord", "strike", "stealFail", "nextLadder", "nextBoard", "startLinks", "startHive", "faceMiss"]);
function label(fn, args) {
  switch (fn) {
    case "lCorrect": return "Correct · " + tName(S.L?.control);
    case "lWrong": return "Wrong · " + tName(S.L?.control);
    case "tapLetter": return "Letter " + (S.L?.ladder?.w[args[0]]?.[args[1]] || "");
    case "nextLetter": return "Next letter";
    case "pickWord": return "Pick word";
    case "giveWord": return "Give word away";
    case "hReveal": return "Reveal · " + (S.H?.board?.a[args[0]]?.[0] || "");
    case "strike": return "Strike " + ((S.H?.strikes || 0) + 1);
    case "choosePlay": return tName(args[0]) + " play";
    case "adjScore": return tName(args[0]) + " " + (args[1] > 0 ? "+" : "") + args[1];
    case "setControl": return "Control → " + tName(args[0]);
    case "timeUp": return "Time up · " + tName(S.L?.control);
    case "lClock": return S.L?.clock?.running ? "Pause clock" : "Start clock";
    case "joinTeam": return args[0] + " → " + tName(args[1]);
    case "moveMember": return "Move " + args[0];
    default: return ({startLinks: "Start Missing Links", startHive: "Start Hive Mind", nextLadder: "Next ladder", nextBoard: "Next board", stealFail: "Steal failed", faceMiss: "Face-off miss", hBuzz: "Buzz", faceNext: "Buzzers", showQ: "Show question", finish: "End game", toLobby: "Back to setup", startOver: "Start over", extraRound: "Tie-breaker", adjBank: "Bank change", adjStrikes: "Strikes change", setPlaying: "Playing team change", skipPuzzle: "Skip puzzle"})[fn] || fn;
  }
}
function act(fn, ...args) {
  if (!A[fn]) return;
  if (GUARDED.has(fn) && lastTap.fn === fn && now() - lastTap.at < 450) return;
  lastTap = {fn, at: now()};
  const snap = {t: now(), s: JSON.stringify(S), l: label(fn, args)};
  const rev = S.rev;
  try { A[fn](...args); } catch (e) { console.error(e); S = JSON.parse(snap.s); toast("That didn't work, so nothing changed."); render(); return; }
  if (JSON.stringify(S) === snap.s) { render(); return; }
  undo.push(snap); if (undo.length > 40) undo.shift(); lsSet(LS_UNDO, undo);
  S.rev = (rev || 0) + 1; commit(); render();
}
function doUndo() {
  const u = undo.pop(); if (!u) return; lsSet(LS_UNDO, undo);
  const prev = sane(JSON.parse(u.s)); if (!prev) return;
  const rev = S.rev; S = prev; S.rev = rev + 1; S.flash = null;
  const c = S.L?.clock;
  if (c?.running) { S.L.clock = {...c, running: false, left: Math.max(3000, c.endsAt - u.t)}; toast(`Undid “${u.l}”. The answer clock is paused; tap it to carry on.`); }
  else toast(`Undid “${u.l}”.`);
  commit(); render();
}
function flash(k, extra = {}) { S.flash = {k, at: now(), ...extra}; }

/* Missing Links */
function newLadder() {
  const l = pickFrom(allL(), S.L?.ladder?.id); if (!l) { toast("No word ladders loaded."); return false; }
  const w = l.w.map(x => String(x).toUpperCase()), n = w.length;
  Object.assign(S.L, {ladder: {id: l.id, w}, rev: w.map((x, i) => [...x].map(() => i === 0 || i === n - 1)), solved: w.map((x, i) => i === 0 || i === n - 1), by: w.map(() => null), active: null, sub: "play", clock: null});
  return true;
}
function clockLeft(c = S.L?.clock) { return !c ? 0 : c.running ? Math.max(0, c.endsAt - now()) : c.left; }
function startClock() { const sec = +S.settings.linkSec || 0; if (!S.L) return; S.L.clock = sec ? {running: true, endsAt: now() + sec * 1000, left: sec * 1000, total: sec * 1000} : null; }
function stopClock() { if (S.L) S.L.clock = null; }
function targets() { const s = S.L?.solved || []; const t = s.indexOf(false); if (t < 0) return []; const b = s.lastIndexOf(false); return t === b ? [t] : [t, b]; }
function worth(i) { return Math.max(10, (S.L.rev[i] || []).filter(x => !x).length * 10); }
function ladderDone() { return S.L.solved.every(Boolean); }
function solveGiven(i) { S.L.rev[i] = S.L.rev[i].map(() => true); S.L.solved[i] = true; S.L.by[i] = null; if (S.L.active === i) { S.L.active = null; stopClock(); } flash("given", {i}); if (ladderDone()) S.L.sub = "done"; }

/* Hive Mind */
function newBoard() {
  const b = pickFrom(allH(), S.H?.board?.id); if (!b) { toast("No answer boards loaded."); return false; }
  const a = [...b.a].sort((x, y) => y[1] - x[1]).slice(0, 8);
  Object.assign(S.H, {board: {id: b.id, q: b.q, a}, shown: a.map(() => false), strikes: 0, bank: 0, playing: null, sub: "faceoff", stealer: null, result: null, buzz: null, out: [], bk: uid(), hush: true});
  return true;
}
function award(t, how) { const H = S.H; team(t).score += H.bank; H.result = {team: t, pts: H.bank, how}; H.sub = "award"; S.flash = {k: "award", at: now(), team: t, pts: H.bank, how}; }

const A = {
  startLinks() { S.recorded = false; S.gid = uid(); S.game = "links"; S.phase = "links"; S.teams.forEach(t => t.score = 0); S.winner = null; S.H = null; S.L = {round: 1, control: "A"}; if (!newLadder()) S.phase = "lobby"; },
  pickWord(i) { if (S.L?.sub !== "play" || !targets().includes(i)) return; S.L.active = i; startClock(); if (S.settings.autoFirst && !S.L.rev[i].some(Boolean)) { S.L.rev[i][0] = true; if (S.L.rev[i].every(Boolean)) solveGiven(i); } },
  tapLetter(i, j) { if (S.L?.sub !== "play" || S.L.solved[i] || !targets().includes(i)) return; const was = S.L.active; S.L.active = i; S.L.rev[i][j] = !S.L.rev[i][j]; if (S.L.rev[i][j] || was !== i) startClock(); if (S.L.rev[i].every(Boolean)) solveGiven(i); },
  nextLetter() { const i = S.L?.active; if (i == null) return toast("Pick the top or bottom word first."); const j = S.L.rev[i].indexOf(false); if (j >= 0) A.tapLetter(i, j); },
  lCorrect() {
    const i = S.L?.active; if (i == null) return toast("Pick which word they're guessing first.");
    const pts = worth(i), t = S.L.control; team(t).score += pts;
    S.L.rev[i] = S.L.rev[i].map(() => true); S.L.solved[i] = true; S.L.by[i] = t; S.L.active = null; stopClock();
    flash("correct", {i, team: t, pts}); if (ladderDone()) S.L.sub = "done";
  },
  lWrong(timeUp) {
    const i = S.L?.active; if (i == null) return toast("Pick which word they're guessing first.");
    const from = S.L.control; S.L.control = other(from); flash("wrong", {i, team: from, to: S.L.control, time: !!timeUp}); startClock();
    if (S.settings.autoOnWrong) { const j = S.L.rev[i].indexOf(false); if (j >= 0) { S.L.rev[i][j] = true; if (S.L.rev[i].every(Boolean)) solveGiven(i); } }
  },
  giveWord() { const i = S.L?.active; if (i == null) return; solveGiven(i); S.L.control = other(S.L.control); },
  setControl(t) { if (S.phase === "links" && S.L) { if (S.L.control !== t && S.L.active != null) startClock(); S.L.control = t; } },
  timeUp() { const c = S.L?.clock; if (S.phase !== "links" || !c || !c.running || clockLeft(c) > 0) return; if (S.L.active == null) { S.L.clock = {running: false, endsAt: 0, left: 0, total: c.total}; return; } A.lWrong(true); },
  lClock() { const c = S.L?.clock; if (S.phase !== "links") return; if (!c) return startClock(); if (c.running) S.L.clock = {...c, running: false, left: clockLeft(c)}; else if (c.left > 0) S.L.clock = {...c, running: true, endsAt: now() + c.left}; else startClock(); },
  adjScore(t, d) { team(t).score = Math.max(0, team(t).score + d); if (S.phase === "over") A.finish(); },
  nextLadder() { if (lTotal() && S.L.round >= lTotal()) return A.finish(); S.L.round++; S.L.control = S.L.round % 2 ? "A" : "B"; newLadder(); },
  startHive() { S.recorded = false; S.gid = uid(); S.game = "hive"; S.phase = "hive"; S.teams.forEach(t => t.score = 0); S.winner = null; S.L = null; S.H = {round: 1}; if (!newBoard()) S.phase = "lobby"; },
  hReveal(i) {
    const H = S.H; if (!H || H.shown[i]) return; H.shown[i] = true; H.hush = false;
    if (H.sub === "award") { flash("reveal", {i, pts: 0, late: true}); return; }
    const pts = H.board.a[i][1] * mult(); H.bank += pts; flash("reveal", {i, pts});
    if (H.sub === "steal") return award(H.stealer, "steal");
    if (H.sub === "play" && H.shown.every(Boolean)) award(H.playing, "clear");
  },
  showQ() { if (S.H) S.H.hush = false; }, // until then only the host sees the question, so hearing it is a surprise
  faceMiss() { if (S.H?.sub !== "faceoff") return; S.H.hush = false; if (S.H.buzz) A.faceNext(); flash("x", {n: 1, solo: true}); },
  hBuzz(name) { if (!canBuzz(name)) return; const H = S.H, t = teamWith(name); H.buzz = {name, t}; H.hush = false; H.bk = uid(); flash("buzz", {team: t, name}); },
  faceNext() { const H = S.H; if (H?.sub !== "faceoff" || !H.buzz) return; H.out = H.out?.length ? [] : [H.buzz.t]; H.buzz = null; H.bk = uid(); }, // the other team's buzzers, then everyone's again
  choosePlay(t) { if (S.H?.sub !== "faceoff") return; S.H.playing = t; S.H.sub = "play"; S.H.hush = false; flash("play", {team: t}); if (S.H.shown.every(Boolean)) award(t, "clear"); },
  strike() { const H = S.H; if (H?.sub !== "play") return; H.strikes = Math.min(3, H.strikes + 1); flash("x", {n: H.strikes}); if (H.strikes >= 3) { H.sub = "steal"; H.stealer = other(H.playing); } },
  stealFail() { if (S.H?.sub !== "steal") return; award(S.H.playing, "defend"); S.flash.miss = true; },
  nextBoard() { if (hTotal() && S.H.round >= hTotal()) return A.finish(); S.H.round++; newBoard(); },
  setPlaying(t) { const H = S.H; if (!H) return; if (H.sub === "faceoff") return A.choosePlay(t); H.playing = t; if (H.sub === "steal") H.stealer = other(t); },
  adjStrikes(d) { const H = S.H; if (!H || !["play", "steal"].includes(H.sub)) return; H.strikes = Math.max(0, Math.min(3, H.strikes + d)); if (H.sub === "steal" && H.strikes < 3) { H.sub = "play"; H.stealer = null; } else if (H.sub === "play" && H.strikes >= 3) { H.sub = "steal"; H.stealer = other(H.playing); } },
  adjBank(d) { if (S.H) S.H.bank = Math.max(0, S.H.bank + d); },
  skipPuzzle() { if (S.phase === "links") { S.L.active = null; newLadder(); } else if (S.phase === "hive") newBoard(); },
  finish() {
    const [a, b] = S.teams; S.winner = a.score === b.score ? null : (a.score > b.score ? a.id : b.id); S.phase = "over"; S.flash = {k: "win", at: now()};
    const m = S.match ||= {A: 0, B: 0, games: []}; if (S.recorded) { const last = m.games.pop(); if (last?.w) m[last.w] = Math.max(0, m[last.w] - 1); }
    if (S.winner) m[S.winner] = (m[S.winner] || 0) + 1; m.games.push({g: S.game, w: S.winner, s: [a.score, b.score]}); S.recorded = true;
  },
  joinTeam(name, t) { // a player picked a team on their phone, or the host moved them
    name = String(name).replace(/,/g, "").trim(); if (!canPick(name) || !name || !["A", "B"].includes(t)) return;
    for (const x of S.teams) x.members = membersOf(x.id).filter(n => n.toLowerCase() !== name.toLowerCase()).join(", ");
    team(t).members = [...membersOf(t), name].join(", ");
  },
  moveMember(name, from) { A.joinTeam(name, other(from)); },
  startOver() { const k = freshState(S); k.match = {A: 0, B: 0, games: []}; k.rev = S.rev; S = k; }, // team names stay, scores and the match are cleared
  resetMatch() { S.match = {A: 0, B: 0, games: []}; },
  extraRound() { if (S.phase !== "over") return; S.phase = S.game; S.winner = null; S.flash = null; if (S.game === "links") { S.L.round++; if (lTotal() && S.L.round > lTotal()) S.L.extra = S.L.round - +S.settings.linkRounds; S.L.control = S.teams[0].score <= S.teams[1].score ? "A" : "B"; newLadder(); } else { S.H.round++; S.H.extra = true; newBoard(); } },
  playAgain() { if (S.game === "hive") A.startHive(); else A.startLinks(); },
  toLobby() { const k = freshState(S); k.rev = S.rev; S = k; }
};

/* ================= views ================= */
const app = $("#app-" + SLOT);
function render() {
  const v = VIEW(); if (!v) return;
  try { if (v === "host") renderHost(); else if (v === "screen") renderScreen(); }
  catch (e) {
    console.error(e);
    app.innerHTML = `<div class="host"><div class="panel"><h3>This screen hit a problem</h3>
      <p class="note">Try these in order. The first two don't lose anything.</p>
      <button class="big-cta" data-recover="reload">1. Reload</button>
      <button class="ghost-cta" data-recover="local">2. Clear this device's saved copy and reload</button>
      ${VIEW() === "host" ? `<button class="ghost-cta" data-recover="fresh">3. Start a brand-new game (clears the current one)</button>` : ""}
      <p class="note" style="font-size:12px;opacity:.7">Details for Claude: ${esc(String(e && (e.message || e)).slice(0, 200))} · ${esc(VIEW() || "start")} · ${esc(String(S && S.phase))}</p></div></div>`;
  }
}
const SET = "";


/* ---------- host ---------- */
let fixOpen = false;
// The one thing the host should do next, in plain words.
function guide() {
  const L = S.L, H = S.H; let t;
  if (S.phase === "lobby") t = `Name the two teams, then click <b>Play ${KIND === "hive" ? "Hive Mind" : "Missing Links"}</b>.`;
  else if (S.phase === "links") t = L.sub === "done" ? "Ladder finished. Click <b>Next ladder</b> when everyone's ready." : L.active == null ? `Ask <b>${esc(tName(L.control))}</b>: top or bottom? Then click <b>Pick this</b> next to that word.` : `<b>${esc(tName(L.control))}</b> gets one guess. Click <b>Correct</b> or <b>Wrong</b>. Stuck? Click <b>Next letter</b>.`;
  else if (S.phase === "hive") t = H.sub === "faceoff" ? "Read the question. One player from each team buzzes in. Click any answer they say, then choose which team plays." : H.sub === "play" ? `<b>${esc(tName(H.playing))}</b> take turns naming answers. Click each right one, or <b>Strike</b> if it isn't there.` : H.sub === "steal" ? `<b>${esc(tName(H.stealer))}</b> get one guess to steal. Click the answer if it's there, or <b>Steal failed</b>.` : "Click any hidden answers to show them, then go to the next board.";
  else t = "That's the game. Play again, or click <b>All games</b> to switch.";
  return `<div class="nowbar" role="status"><span>Do this now</span><p>${t}</p>${S.phase === "lobby" ? How.button(KIND === "hive" ? "hive" : "links") : ""}</div>`;
}
function hostBar() {
  const last = undo[undo.length - 1];
  const ctl = S.phase === "links" ? S.L?.control : S.phase === "hive" ? (S.H?.sub === "steal" ? S.H.stealer : S.H?.playing) : null;
  const where = S.phase === "links" ? `Ladder ${ofTotal(S.L.round, lTotal())}` : S.phase === "hive" ? `Board ${ofTotal(S.H.round, hTotal())} · ×${mult()}` : S.phase === "over" ? "Final scores" : "Host console";
  return `<div class="hbar">
    <div class="rd">${esc(GAMES[S.game] || "Game Night")}<small>${where}</small></div>
    ${S.teams.map(t => `<div class="tscore t${t.id} ${ctl === t.id ? "ctl" : ""}"><small>${esc(t.name)}</small><b class="num">${t.score}</b></div>`).join("")}
    ${S.phase === "hive" ? `<div class="stat"><small>Bank</small><b class="num">${S.H.bank}</b></div>` : ""}
    <span class="sp"></span><button class="tbtn" data-go="home">All games</button>${syncChip()}<a class="tbtn" href="${Hub.url}#screen" target="_blank" rel="noopener" style="text-decoration:none">Open TV window ↗</a>
    <button class="tbtn" data-act="undo" ${last ? "" : "disabled"}>Undo${last ? `<small>${esc(last.l)}</small>` : ""}</button>
    ${S.phase !== "lobby" ? `<button class="tbtn fix" data-act="fix">Fix</button><button class="tbtn danger" data-confirm="toLobby">Setup</button>` : ""}<button class="tbtn danger" data-confirm="startOver" title="Clears scores and goes back to setup. Names stay.">Start over</button>
  </div>${guide()}`;
}
function hostLobby() {
  const st = S.settings;
  return hostBar() + (S.match?.games?.length ? `<div class="panel">${matchHTML(false)}<button class="ghost-cta" data-confirm="resetMatch">Reset the match</button></div>` : "") + `<div class="panel"><h3>Teams</h3>
      <div class="teamgrid">${S.teams.map(t => `<div class="teamcard t${t.id}"><label for="tn-${t.id}">Team name</label><input class="fld" id="tn-${t.id}" data-team="${t.id}" data-f="name" value="${esc(t.name)}" maxlength="24" autocomplete="off"><label for="tm-${t.id}">Players <small>join from their phones, or type names</small></label><input class="fld" id="tm-${t.id}" data-team="${t.id}" data-f="members" value="${esc(t.members || "")}" placeholder="Names, separated by commas" autocomplete="off">${membersOf(t.id).length ? `<div class="frow">${membersOf(t.id).map(n => `<button class="pick" data-act="moveMember" data-args="${esc(JSON.stringify([n, t.id]))}" aria-label="Move ${esc(n)} to ${esc(tName(other(t.id)))}">${esc(n)} → ${esc(tName(other(t.id)))}</button>`).join("")}</div>` : ""}</div>`).join("")}</div></div>
    <div class="games">
      <div class="gcard" ${KIND === "hive" ? "hidden" : ""}><h3>Missing Links</h3>
        <div class="demo"><span class="on">S</span><span class="on">N</span><span class="on">O</span><span class="on">W</span>&nbsp;→&nbsp;<span class="on">B</span><span>A</span><span>L</span><span>L</span>&nbsp;→&nbsp;<span>R</span><span>O</span><span>O</span><span>M</span></div>
        <p class="note">Each word pairs with the next. Teams take turns from the top or the bottom; you reveal letters by tapping them. A word is worth 10 points for every letter still hidden when it's solved. The answer clock starts when a word is picked and restarts with each new letter; if it runs out, control passes to the other team.</p>
        <div class="setg"><label>Ladders<select class="fld" id="s-linkRounds" data-s="linkRounds">${[1, 2, 3, 4, 5, 6, 8, 10, 12, 0].map(v => `<option value="${v}" ${st.linkRounds == v ? "selected" : ""}>${v ? v + " ladder" + (v === 1 ? "" : "s") : "Endless (play until you stop)"}</option>`).join("")}</select></label></div>
        <div class="setg"><label>Answer clock<select class="fld" id="s-linkSec" data-s="linkSec">${[0, 10, 15, 20, 30, 45, 60].map(v => `<option value="${v}" ${st.linkSec == v ? "selected" : ""}>${v ? v + " seconds per guess" : "Off"}</option>`).join("")}</select></label></div>
        <label class="tog"><input type="checkbox" id="s-autoFirst" data-s="autoFirst" ${st.autoFirst ? "checked" : ""}> Show the first letter when a word is picked</label>
        <label class="tog"><input type="checkbox" id="s-autoOnWrong" data-s="autoOnWrong" ${st.autoOnWrong ? "checked" : ""}> Reveal another letter after a wrong guess</label>
        <p class="note">${loaded ? `${allL().filter(x => !used.has(x.id)).length} unplayed ladders.` : "Loading…"}</p>
        <div class="frow"><button class="big-cta" style="flex:1" data-act="startLinks" ${loaded ? "" : "disabled"}>Play Missing Links</button></div>
        <button class="ghost-cta" data-gen="L" ${genBusy ? "disabled" : ""}>${genBusy === "L" ? "Claude is writing ladders…" : "Get 12 new ladders from Claude"}</button>
      </div>
      <div class="gcard" ${KIND === "hive" ? "" : "hidden"}><h3>Hive Mind</h3>
        <p class="note">A face-off decides who plays each board. Three strikes and the other team can steal the bank with one answer. Answer boards are estimates of what a crowd would say, not real survey results.</p>
        <div class="setg"><label>Boards<select class="fld" id="s-hive" data-s="hive">${Object.entries(HIVE_PRESETS).map(([k, p]) => `<option value="${k}" ${st.hive === k ? "selected" : ""}>${p.name}</option>`).join("")}</select></label></div>
        <p class="note">${loaded ? `${allH().filter(x => !used.has(x.id)).length} unplayed boards.` : "Loading…"}</p>
        <div class="frow"><button class="big-cta" style="flex:1" data-act="startHive" ${loaded ? "" : "disabled"}>Play Hive Mind</button></div>
        <button class="ghost-cta" data-gen="H" ${genBusy ? "disabled" : ""}>${genBusy === "H" ? "Claude is writing boards…" : "Get 10 new boards from Claude"}</button>
      </div>
    </div>`;
}
function hostLinks() {
  const L = S.L, w = L.ladder.w, tg = targets(), c = L.control;
  const rows = w.map((word, i) => {
    const solved = L.solved[i], isT = tg.includes(i) && !solved, act = L.active === i;
    const lab = solved ? (L.by[i] ? `<span class="won-by t${L.by[i]}">${esc(tName(L.by[i]))}</span>` : (i === 0 || i === w.length - 1 ? "Given" : "No points")) : act ? "Guessing" : isT ? "Pick this" : "Locked";
    return `<div class="hrow ${solved ? "done" : ""} ${isT ? "tgt" : ""} ${act ? "act t" + c : ""}">
      <button class="rowpick" data-act="pickWord" data-args="[${i}]" ${isT && !act ? "" : "disabled"}>${lab}</button>
      <div class="hl">${[...word].map((ch, j) => `<button class="ht ${L.rev[i][j] ? "on" : ""}" data-act="tapLetter" data-args="[${i},${j}]" ${solved || !isT ? "disabled" : ""} aria-label="${L.rev[i][j] ? "Hide" : "Reveal"} letter ${j + 1} of word ${i + 1}">${esc(ch)}</button>`).join("")}</div>
      ${act ? `<span class="hw num">${worth(i)}</span>` : "<span></span>"}</div>`;
  }).join("");
  const a = L.active;
  const pad = L.sub === "done"
    ? `<button class="big-cta" data-act="nextLadder">${lTotal() && L.round >= lTotal() ? "See the final scores" : "Next ladder"}</button>${!lTotal() || L.round < lTotal() ? `<button class="ghost-cta" data-confirm="finish">Finish the game here</button>` : ""}`
    : `<div class="pad">
        <button class="key ok" data-act="lCorrect" ${a == null ? "disabled" : ""}>Correct<small>+${a == null ? "" : worth(a)} to ${esc(tName(c))} · C</small></button>
        <button class="key no" data-act="lWrong" ${a == null ? "disabled" : ""}>Wrong<small>Over to ${esc(tName(other(c)))} · X</small></button>
        <button class="key alt sm" data-act="nextLetter" ${a == null ? "disabled" : ""}>Next letter<small>N</small></button>
        <button class="key sm" style="color:var(--mist)" data-act="giveWord" ${a == null ? "disabled" : ""}>Give it away<small>No points</small></button>
      </div>`;
  return hostBar() + `<div class="hgrid"><div class="panel">
      <h3>${L.sub === "done" ? "Ladder complete" : a == null ? `<span class="t${c} tc">${esc(tName(c))}</span>: top or bottom?` : `Guessing: <span class="t${c} tc">${esc(tName(c))}</span>`}<small>${L.sub === "done" ? "" : a == null ? "Tap Pick on the word they choose" : "Tap letters to reveal them; tap again to hide"}</small></h3>
      ${rows}</div>
    <div class="panel">${S.settings.linkSec ? (() => { const cl = L.clock, t = clockLeft(cl); return `<button class="clock ${cl?.running ? "run" : ""} ${cl && t <= 5000 ? "low" : ""}" id="lhclock" data-act="lClock" style="margin-bottom:12px" aria-label="Start or pause the answer clock"><span class="ledwin"><b class="led" id="lhtime">${cl ? mmss(t) : mmss(S.settings.linkSec * 1000)}</b></span><span class="st">${cl?.running ? "Running · tap to pause<br><span class='kbd'>space</span>" : cl && t > 0 ? "Paused · tap to go" : a == null ? "Starts when a word is picked" : "Tap to restart"}</span></button>`; })() : ""}<h3>Control</h3><div class="choice">${S.teams.map(t => `<button class="t${t.id} ${c === t.id ? "on" : ""}" style="color:var(--tc)" data-act="setControl" data-args='["${t.id}"]'>${esc(t.name)}</button>`).join("")}</div>${pad}
      <p class="note">On a keyboard: <span class="kbd">C</span> correct, <span class="kbd">X</span> wrong, <span class="kbd">N</span> next letter, <span class="kbd">space</span> clock, <span class="kbd">Z</span> undo.</p></div></div>`;
}
function hostHive() {
  const H = S.H, m = mult(), b = H.board;
  const list = b.a.map((x, i) => `<button class="ans ${H.shown[i] ? "on" : ""}" data-act="hReveal" data-args="[${i}]" ${H.shown[i] ? "disabled" : ""}><span class="n">${i + 1}</span>${esc(x[0])}<b class="num">${+x[1] * m || 0}</b></button>`).join("");
  const strikes = `<div class="strk">${[1, 2, 3].map(n => `<i class="${H.strikes >= n ? "on" : ""}">✕</i>`).join("")}</div>`;
  let ctrl = "";
  if (H.sub === "faceoff") ctrl = `<h3 class="${H.buzz ? "t" + H.buzz.t : ""}">${H.buzz ? `<span class="tc">${esc(H.buzz.name)}</span> buzzed first` : "Face-off"}<small>${H.buzz ? `For ${esc(tName(H.buzz.t))}. ` : window.Phones ? (H.out?.length ? `Only ${esc(tName(other(H.out[0])))} can buzz now. ` : "Everyone's buzzer is on. ") : ""}Reveal what the two buzzers say, then pick who plays</small></h3>
    ${H.hush ? `<p class="note"><b>Only you can see the question.</b> Read it out loud. It goes on the TV when ${window.Phones ? "someone buzzes, or when " : ""}you show it.</p><button class="big-cta" data-act="showQ">Show the question on the TV</button>` : ""}
    ${H.buzz ? `<button class="ghost-cta" data-act="faceNext">${H.out?.length ? "Open everyone's buzzers again" : `Let ${esc(tName(other(H.buzz.t)))} buzz`}</button>` : ""}
    <button class="key no sm" data-act="faceMiss">Not on the board<small>Shows an ✕, no strike</small></button>
    <div class="pad">${S.teams.map(t => `<button class="key tm t${t.id} sm" data-act="choosePlay" data-args='["${t.id}"]'>${esc(t.name)} play</button>`).join("")}</div>`;
  else if (H.sub === "play") ctrl = `<h3 class="t${H.playing}"><span class="tc">${esc(tName(H.playing))}</span> playing<small>Tap answers as they get them</small></h3>${strikes}
    <button class="key no" data-act="strike">Strike ✕<small>${H.strikes} of 3 · X</small></button>`;
  else if (H.sub === "steal") ctrl = `<h3 class="t${H.stealer}"><span class="tc">${esc(tName(H.stealer))}</span> can steal<small>One answer, after a team huddle</small></h3>${strikes}
    <p class="note">If their answer is on the board, tap it above and they take the bank of <b class="lit-gold">${H.bank}</b>.</p>
    <button class="key no" data-act="stealFail">Steal failed<small>Bank goes to ${esc(tName(H.playing))}</small></button>`;
  else ctrl = `<h3 class="t${H.result?.team}"><span class="tc">${esc(tName(H.result?.team))}</span> take ${H.result?.pts ?? 0}</h3>
    <p class="note">Tap any answers still hidden to show them (no points).</p>
    <button class="big-cta" data-act="nextBoard">${hTotal() && H.round >= hTotal() ? "See the final scores" : `Next board${hTotal() ? "" : ` (×${hMult()[H.round % hMult().length]})`}`}</button>${!hTotal() || H.round < hTotal() ? `<button class="ghost-cta" data-confirm="finish">Finish the game here</button>` : ""}`;
  return hostBar() + `<div class="hgrid"><div class="panel">
      <div class="who"><span class="lbl">Board ${H.round} · points ×${m}</span></div>
      <div class="qcard"><p class="q">${esc(b.q)}</p></div>
      <div class="anslist">${list}</div>
      <p class="note">On a keyboard: <span class="kbd">1</span>–<span class="kbd">${b.a.length}</span> reveal answers, <span class="kbd">X</span> strike, <span class="kbd">Z</span> undo.</p></div>
    <div class="panel">${ctrl}</div></div>`;
}
function matchHTML(big) {
  const m = S.match || {A: 0, B: 0, games: []}; if (!m.games?.length) return "";
  const names = {links: "Missing Links", hive: "Hive Mind"};
  return big ? `<div class="sub">Match after ${m.games.length} game${m.games.length === 1 ? "" : "s"}: <b class="tA" style="color:var(--tc)">${esc(tName("A"))} ${m.A}</b> – <b class="tB" style="color:var(--tc)">${m.B} ${esc(tName("B"))}</b></div>`
    : `<h3>Tonight's match <small>${m.games.length} game${m.games.length === 1 ? "" : "s"} played</small></h3>
      <div class="frow">${S.teams.map(t => `<div class="tscore t${t.id}" style="border:0"><small>${esc(t.name)}</small><b class="num">${m[t.id] || 0}</b></div>`).join("")}</div>
      <div class="histlist">${m.games.map((g, i) => `<div><span>Game ${i + 1} · ${names[g.g] || ""}</span><span>${g.w ? esc(tName(g.w)) + " won" : "Tie"} · ${g.s.join("–")}</span></div>`).join("")}</div>`;
}
function hostOver() {
  const w = S.winner;
  return hostBar() + `<div class="hgrid"><div class="panel">
    <h3>${w ? `<span class="t${w} tc">${esc(tName(w))}</span> win` : "It's a tie"}</h3>
    <p class="note">${S.teams.map(t => `${esc(t.name)}: <b>${t.score}</b>`).join(" · ")}</p>
    ${w ? "" : `<button class="big-cta" data-act="extraRound">Play a tie-breaker ${S.game === "links" ? "ladder" : "board"}</button>`}
    <button class="${w ? "big-cta" : "ghost-cta"}" data-act="playAgain">Play ${esc(GAMES[S.game])} again</button>
    <button class="ghost-cta" data-go="home">All games</button>
    <button class="ghost-cta" data-act="toLobby">Back to setup</button></div>
    <div class="panel">${matchHTML(false) || `<p class="note">Game wins add up across the night in a match score.</p>`}<p class="note">The match keeps counting until you reset it in setup.</p></div></div>`;
}
function fixSheet() {
  let h = `<div class="sheet-back"><div class="sheet" role="dialog" aria-label="Fix a mistake">
    <div class="frow"><h2>Fix a mistake</h2><span class="sp"></span><button class="pick" data-act="closeFix">Done</button></div>
    <p class="note">Every change here can be undone too.</p>`;
  if (undo.length) h += `<section><h4>Recent actions</h4><div class="histlist">${undo.slice(-8).reverse().map((u, i) => `<div><span>${esc(u.l)}</span><span>${i === 0 ? "latest" : ""}</span></div>`).join("")}</div><div class="frow"><button class="pick" data-act="undo">Undo latest</button></div></section>`;
  h += `<section><h4>Scores</h4>${S.teams.map(t => `<div class="frow t${t.id}"><span class="lbl tc">${esc(t.name)}</span><span class="val num">${t.score}</span>${[-50, -10, 10, 50].map(n => `<button class="pick" data-act="adjScore" data-args='["${t.id}",${n}]'>${n > 0 ? "+" : "−"}${Math.abs(n)}</button>`).join("")}</div>`).join("")}</section>`;
  if (S.phase === "links") h += `<section><h4>Team in control</h4><div class="frow">${S.teams.map(t => `<button class="pick ${S.L.control === t.id ? "on" : ""}" data-act="setControl" data-args='["${t.id}"]'>${esc(t.name)}</button>`).join("")}</div></section>
    <section><h4>This ladder</h4><div class="frow"><button class="pick bad" data-confirm="skipPuzzle">Swap for a new ladder</button><button class="pick" data-confirm="finish">End the game now</button></div></section>`;
  if (S.phase === "hive") { const H = S.H; h += `<section><h4>This board</h4>
    ${H.sub !== "faceoff" && H.sub !== "award" ? `<div class="frow"><span class="lbl">Playing team</span>${S.teams.map(t => `<button class="pick ${H.playing === t.id ? "on" : ""}" data-act="setPlaying" data-args='["${t.id}"]'>${esc(t.name)}</button>`).join("")}</div>
    <div class="frow"><span class="lbl">Strikes</span><span class="val num">${H.strikes}</span><button class="pick" data-act="adjStrikes" data-args="[-1]">−1</button><button class="pick" data-act="adjStrikes" data-args="[1]">+1</button></div>` : ""}
    ${H.sub !== "award" ? `<div class="frow"><span class="lbl">Bank</span><span class="val num">${H.bank}</span>${[-10, -1, 1, 10].map(n => `<button class="pick" data-act="adjBank" data-args="[${n}]">${n > 0 ? "+" : "−"}${Math.abs(n)}</button>`).join("")}</div>` : ""}
    <div class="frow"><button class="pick bad" data-confirm="skipPuzzle">Swap for a new board</button><button class="pick" data-confirm="finish">End the game now</button></div></section>`; }
  return h + `</div></div>`;
}
function renderHost() {
  const f = document.activeElement; const fid = f?.id; const sel = fid && f.selectionStart != null ? [f.selectionStart, f.selectionEnd] : null;
  const scrollY = window.scrollY, sheetScroll = $(".sheet-back")?.scrollTop;
  const h = S.phase === "links" ? hostLinks() : S.phase === "hive" ? hostHive() : S.phase === "over" ? hostOver() : hostLobby();
  app.innerHTML = `<div class="host">${h}</div>${fixOpen && S.phase !== "lobby" ? fixSheet() : ""}`;
  if (sheetScroll != null) { const sb = $(".sheet-back"); if (sb) sb.scrollTop = sheetScroll; }
  if (scrollY) window.scrollTo(0, scrollY);
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); if (sel && el.setSelectionRange) try { el.setSelectionRange(...sel); } catch {} } }
}

/* ---------- host events ---------- */
let lobbyT;
function lobbySave() { clearTimeout(lobbyT); lobbyT = setTimeout(() => { S.rev++; commit(); }, 400); }
const confirmArm = {};
function armConfirm(key, b) {
  if (confirmArm[key]) { confirmArm[key] = false; return true; }
  confirmArm[key] = true; const old = b.innerHTML; b.textContent = "Tap again to confirm";
  setTimeout(() => { confirmArm[key] = false; if (b.isConnected) b.innerHTML = old; }, 2500); return false;
}
app.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b && e.target.classList?.contains("sheet-back")) { fixOpen = false; render(); return; }
  if (!b || b.disabled) return;
  if (b.dataset.go !== undefined) { Hub.go(b.dataset.go); return; }
  if (VIEW() !== "host") return;
  const d = b.dataset;
  if (d.gen) return genContent(d.gen);
  if (d.confirm) {
    if (!armConfirm(d.confirm, b)) return;
    fixOpen = false; return act(d.confirm);
  }
  if (d.act) {
    if (d.act === "undo") return doUndo();
    if (d.act === "fix") { fixOpen = true; render(); return; }
    if (d.act === "closeFix") { fixOpen = false; render(); return; }
    let args = []; try { args = d.args ? JSON.parse(d.args) : []; } catch {}
    return act(d.act, ...args);
  }
});
app.addEventListener("input", e => {
  if (VIEW() !== "host") return; const t = e.target;
  if (t.dataset.team) { const tm = team(t.dataset.team); tm[t.dataset.f] = t.dataset.f === "name" ? t.value.slice(0, 24) : t.value; lobbySave(); }
});
app.addEventListener("change", e => {
  if (VIEW() !== "host") return; const t = e.target, k = t.dataset.s; if (!k) return;
  S.settings[k] = t.type === "checkbox" ? t.checked : (k === "hive" ? t.value : +t.value);
  S.rev++; commit(); render();
});
document.addEventListener("keydown", e => {
  if (VIEW() !== "host" || e.target.closest?.("input,select,textarea") || e.metaKey || e.ctrlKey || e.altKey || e.repeat || document.querySelector("dialog[open]")) return;
  const k = e.key.toLowerCase();
  if (k === " " && e.target.closest?.("button,a,summary")) return;
  if (k === "escape" && fixOpen) { fixOpen = false; render(); return; }
  if (fixOpen) return;
  if (k === "z") return doUndo();
  if (S.phase === "links" && S.L.sub === "play") { if (k === "c") act("lCorrect"); else if (k === "x") act("lWrong"); else if (k === "n") act("nextLetter"); else if (k === " " && S.settings.linkSec) { e.preventDefault(); act("lClock"); } }
  if (S.phase === "hive") { if (/^[1-8]$/.test(k) && +k <= S.H.board.a.length) act("hReveal", +k - 1); else if (k === "x") act(S.H.sub === "faceoff" ? "faceMiss" : "strike"); }
});

/* ---------- big screen ---------- */
let seenFlash = 0, lastPhase = null, lastScores = "", prevRev = null, prevRevId = null, prevShown = null, prevShownId = null;
function scorebar(center, ctl, label, bump) {
  const plate = t => `<div class="tplate t${t.id} ${ctl === t.id ? "ctl" : ""} ${bump === t.id ? "bump" : ""}"><div class="tx"><div class="tn">${esc(t.name)}</div>${t.members ? `<div class="tm">${esc(t.members)}</div>` : ""}${ctl === t.id ? `<div class="tctl">${label}</div>` : ""}</div><span class="ledwin"><b class="led num">${t.score}</b></span></div>`;
  return `<div class="sbar">${plate(S.teams[0])}<div class="smid">${center}</div>${plate(S.teams[1])}</div>`;
}
function screenLinks(f, isNew) {
  const L = S.L, w = L.ladder.w, n = w.length, maxLen = Math.max(...w.map(x => x.length)), tg = targets();
  const u = Math.min(innerWidth / 100, innerHeight * 1.78 / 100);
  const t = Math.max(18, Math.min(u * 7.2, innerHeight * .6 / (n * 1.68), innerWidth * .74 / (maxLen * 1.13 + 3.6)));
  const newLad = prevRevId !== L.ladder.id;
  const rows = w.map((word, i) => {
    const solved = L.solved[i], act = L.active === i, by = L.by[i];
    let cls = solved ? (by ? `won t${by}` : (i === 0 || i === n - 1 ? "fixed" : "given")) : act ? `act t${L.control}` : tg.includes(i) ? "tgt" : "";
    if (isNew && f.i === i && f.k === "correct") cls += " pop";
    if (isNew && f.i === i && f.k === "wrong") cls += " shake";
    let k = 0;
    const tiles = [...word].map((ch, j) => {
      const on = L.rev[i][j], flip = on && !newLad && prevRev?.[i] && prevRev[i][j] === false && !(isNew && f.k === "correct" && f.i === i);
      return `<span class="tl ${on ? "on" : ""} ${flip ? "flip" : ""}" style="--k:${flip ? k++ : j}">${on ? esc(ch) : ""}</span>`;
    }).join("");
    return `<div class="wrow ${cls}" data-i="${i}">${tiles}${act ? `<span class="worth"><small>Worth</small><span class="ledwin gold"><b class="led gold num">${worth(i)}</b></span></span>` : ""}</div>`;
  }).join("");
  const flips = !newLad && prevRev ? L.rev.reduce((s, r, i) => s + r.filter((x, j) => x && prevRev[i]?.[j] === false).length, 0) : 0;
  prevRev = L.rev.map(r => [...r]); prevRevId = L.ladder.id;
  const c = L.control;
  const status = L.sub === "done" ? `<div class="status done">Ladder complete · ${S.teams.map(t => `<b class="t${t.id}" style="color:var(--tc)">${esc(t.name)} ${t.score}</b>`).join(" · ")}</div>`
    : L.active == null ? `<div class="status t${c}"><b>${esc(tName(c))}</b>, top or bottom?</div>`
    : `<div class="status t${c}"><b>${esc(tName(c))}</b> guessing for ${worth(L.active)}</div>`;
  let overlay = "";
  if (isNew && f.k === "wrong") overlay = `<div class="passto t${f.to}"><div><i>${f.time ? "" : "✕"}</i><b>${f.time ? "Time. " : ""}Over to ${esc(tName(f.to))}</b></div></div>`;
  return {html: `<div class="gstage">${scorebar(`<div class="kicker">Missing Links</div><div class="gname lit-ice">Ladder ${L.round}${lTotal() ? `<span style="color:var(--dim)"> / ${lTotal()}</span>` : ""}</div>${S.settings.linkSec && L.sub === "play" ? `<span class="ledwin lclock ${L.clock?.running ? "" : "paused"}" id="lclock"><b class="led num" id="ltime">${mmss(L.clock ? clockLeft() : S.settings.linkSec * 1000)}</b></span>` : ""}`, c, "In control", isNew && f.k === "correct" ? f.team : null)}<div class="ladderwrap" style="--t:${t.toFixed(1)}px"><div class="lad">${rows}</div></div>${status}</div>${overlay}`, flips};
}
function screenHive(f, isNew) {
  const H = S.H, b = H.board, m = mult(), n = b.a.length, rowsN = Math.ceil(n / 2);
  const newBoardShown = prevShownId !== b.id;
  const slots = b.a.map((x, i) => {
    const on = H.shown[i], flip = on && !newBoardShown && prevShown && prevShown[i] === false;
    return on ? `<div class="slot on ${flip ? "flip" : ""}" data-i="${i}"><span class="sa">${esc(x[0])}</span><span class="sp">${+x[1] || 0}</span></div>` : `<div class="slot ${H.sub === "award" ? "late" : ""}" data-i="${i}"><span class="sn">${i + 1}</span></div>`;
  }).join("");
  prevShown = [...H.shown]; prevShownId = b.id;
  const ctl = H.sub === "steal" ? H.stealer : H.playing;
  const label = H.sub === "steal" ? "Steal" : H.sub === "award" ? "" : "Playing";
  const center = `<div class="kicker">Hive Mind · board ${ofTotal(H.round, hTotal())}</div><div class="bankbox"><small>Bank</small><span class="ledwin gold"><b class="led gold num" id="hbank">${H.bank}</b></span>${m > 1 ? `<em>×${m} points</em>` : ""}</div>`;
  const foot = H.sub === "faceoff" ? H.buzz ? `<div class="status t${H.buzz.t}"><b>${esc(H.buzz.name)}</b> buzzed first</div>` : `<div class="status">Face-off · ${H.out?.length ? `${esc(tName(other(H.out[0])))}, buzz in` : "first to buzz in"}</div>`
    : H.sub === "play" ? `<div class="hfoot"><div class="status t${H.playing}"><b>${esc(tName(H.playing))}</b> playing</div><div class="strikes">${[1, 2, 3].map(k => `<i class="${H.strikes >= k ? "on" : ""}">✕</i>`).join("")}</div></div>`
    : H.sub === "steal" ? `<div class="hfoot"><div class="status t${H.stealer}"><b>${esc(tName(H.stealer))}</b> can steal with one answer</div><div class="strikes">${[1, 2, 3].map(() => `<i class="on">✕</i>`).join("")}</div></div>`
    : `<div class="status done t${H.result?.team}"><b>${esc(tName(H.result?.team))}</b> take ${H.result?.pts ?? 0}</div>`;
  let overlay = "";
  if (isNew && f.k === "x") overlay = `<div class="xover">${Array.from({length: f.solo ? 1 : f.n}, () => "<i>✕</i>").join("")}</div>`;
  if (isNew && f.k === "award") overlay = (f.miss ? `<div class="xover"><i>✕</i></div>` : "") + `<div class="banner t${f.team}"><div><small>${f.how === "steal" ? "Stolen" : f.how === "defend" ? "Steal failed" : "Board cleared"}</small><b>${esc(tName(f.team))} +${f.pts}</b></div></div>`;
  if (isNew && f.k === "buzz") overlay = `<div class="banner t${f.team}"><div><small>Buzzed first</small><b>${esc(f.name)}</b></div></div>`;
  if (isNew && f.k === "play") overlay = `<div class="banner t${f.team}"><div><small>Playing this board</small><b>${esc(tName(f.team))}</b></div></div>`;
  return `<div class="gstage">${scorebar(center, H.sub === "award" ? null : ctl, label, isNew && f.k === "award" ? f.team : null)}<div class="hivewrap"><div class="hq lit-ice">${H.hush ? "Listen to the host" : esc(b.q)}</div><div class="board" style="--r:${rowsN}">${slots}</div>${foot}</div></div>${overlay}`;
}
function screenCtrl() { return `<div class="scr-ctrl" id="sctrl">${syncChip()}<button id="sfx">${AU.on ? "Sound on (M)" : "Turn sound on"}</button><button id="fs">Full screen (F)</button></div>`; }
function renderScreen() {
  const f = S.flash; const isNew = !!(f && f.at !== seenFlash && now() - f.at < 4000);
  const phaseChanged = S.phase !== lastPhase; const prevPhase = lastPhase; lastPhase = S.phase;
  if (isNew) seenFlash = f.at;
  let body = "", flips = 0;
  if (S.phase === "links" && S.L?.ladder) { const r = screenLinks(f, isNew); body = r.html; flips = r.flips; }
  else if (S.phase === "hive" && S.H?.board) body = screenHive(f, isNew);
  else if (S.phase === "over") {
    const w = S.winner;
    body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
      <div class="kicker">${esc(GAMES[S.game] || "Game Night")} · final scores</div>
      <div class="huge slam ${w ? "t" + w : ""}" style="${w ? "color:var(--tc);text-shadow:0 0 .2em color-mix(in srgb,var(--tc) 60%,transparent)" : ""}">${w ? esc(tName(w)) + " win" : "It's a tie"}</div>
      <div class="finalrow">${S.teams.map(t => `<div class="tplate t${t.id} ${w === t.id ? "ctl" : ""}"><div class="tx"><div class="tn">${esc(t.name)}</div></div><span class="ledwin"><b class="led num">${t.score}</b></span></div>`).join("")}</div>
      ${matchHTML(true)}
    </div></div></div>`;
  } else {
    body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
      <div class="kicker">Tonight</div>
      <div class="huge"><span class="lit-ice">Game</span> <span class="lit-cyan">Night</span></div>
      <div class="finalrow">${S.teams.map(t => `<div class="tplate t${t.id}"><div class="tx"><div class="tn">${esc(t.name)}</div>${t.members ? `<div class="tm">${esc(t.members)}</div>` : ""}</div></div>`).join("")}</div>
      ${matchHTML(true)}
      <div class="sub">Waiting for the host to pick a game: the next game.</div>
    </div></div></div>`;
  }
  const nag = !AU.on ? `<button class="sound-nag" id="sfx2">Click anywhere to turn on sound</button>` : "";
  app.innerHTML = `<div class="scr grain ${phaseChanged ? "enter" : ""} ${S.phase === "over" ? "party" : ""}">${SET}${body}${phaseChanged && prevPhase !== null ? '<div class="wipe"></div>' : ""}${nag}${screenCtrl()}</div>`;
  if (S.phase === "over") { if (phaseChanged) FX.confetti(); } else FX.stopConfetti();
  if (isNew) { playFx(f); requestAnimationFrame(() => fxFor(f)); }
  else if (flips) SFX.flip();
  if (phaseChanged && prevPhase !== null) phaseSound();
}
function playFx(f) {
  if (!AU.on) return;
  ({correct: () => { SFX.ding(); SFX.correct(6); }, wrong: () => { if (!f.time) SFX.strike(); }, given: SFX.whoosh, reveal: () => f.late ? SFX.flip() : SFX.ding(), x: SFX.strike, buzz: () => { SFX.thump(); SFX.ding(); }, play: SFX.whoosh, award: () => { if (f.miss) SFX.strike(); SFX.bank(); setTimeout(() => AU.on && SFX.fanfare(), 350); }, win: () => {}}[f.k] || (() => {}))();
}
function fxFor(f) {
  const tc = id => id === "B" ? ["#131313", "#FFC79E", "#D9742B"] : ["#131313", "#D5ACFF", "#A47CE6"];
  if (f.k === "correct") {
    const row = $(`.wrow[data-i="${f.i}"]`); const c = centerOf(row);
    if (c) { FX.burst(c.x, c.y, {n: 60, colors: tc(f.team), speed: 8, spread: c.w}); const p = document.createElement("div"); p.className = `plus t${f.team}`; p.textContent = "+" + f.pts; p.style.left = (c.x + c.w / 2 + 40) + "px"; p.style.top = c.y + "px"; $(".scr")?.append(p); }
  } else if (f.k === "reveal" && !f.late) {
    const c = centerOf($(`.slot[data-i="${f.i}"]`)); if (c) FX.burst(c.x, c.y, {n: 34, colors: ["#131313", "#D5ACFF", "#E0A92E"], speed: 6, spread: c.w * .8});
  } else if (f.k === "award") {
    const v = centerOf($("#hbank")), plate = centerOf($(`.tplate.t${f.team}`));
    if (v && plate) FX.stream(v.x, v.y, plate.x, plate.y, {n: 40, colors: ["#E0A92E", "#EFCB57", "#131313"]});
  }
}
function phaseSound() {
  if (!AU.on) return;
  ({links: SFX.sting, hive: SFX.sting, over: SFX.fanfare, lobby: SFX.whoosh}[S.phase] || (() => {}))();
}
function centerOf(el) { if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height}; }
addEventListener("resize", () => { if (VIEW() === "screen") render(); });

/* ---------- boot ---------- */
let connectedFor = null, race = null;
async function boot() {
  const v = VIEW();
  if (v === "host") { Played.get(LS_USED).forEach(id => used.add(id)); mergeGen(lsGet(LS_GEN)); }
  render(); wake();
  if (v === "host" && !loaded) loadContent().then(() => { if (VIEW() === "host") render(); });
  if (connectedFor === null && (v === "host" || v === "screen")) { connectedFor = v; connect(v); }
}
// Answer clock: redraw the digits, tick the last seconds on the big screen, and let the host (the only writer) call time.
let lastTickSec = -1;
setInterval(() => {
  if (S.phase !== "links" || !S.L) return;
  const c = S.L.clock, t = clockLeft(c), v = VIEW();
  const el = $(v === "host" ? "#lhtime" : "#ltime"); if (el && c) el.textContent = mmss(t);
  $(v === "host" ? "#lhclock" : "#lclock")?.classList.toggle("low", !!c && c.running && t <= 5000);
  if (v === "host" && c?.running && t <= 0) act("timeUp");
}, 200);
if (window.LOCAL_TEST) window["__" + SLOT] = {get S() { return S; }, act, undo: doUndo, get undoLen() { return undo.length; }, get loaded() { return loaded; }, targets, worth};
return {
  show(v) { curView = v; lastPhase = null; fixOpen = false; boot(); },
  hide() { if (curView === "host" && S.L?.clock?.running) act("lClock"); curView = ""; app.innerHTML = ""; FX.stopConfetti(true); },
  render,
  clock: () => S.phase === "links" && S.L?.clock?.running ? {key: "gn" + S.L.clock.endsAt, left: clockLeft()} : null,
  timedOut: () => S.flash?.k === "wrong" && !!S.flash.time && now() - S.flash.at < 4000,
  played: () => Played.get(LS_USED).length, forget() { used.clear(); Played.set(LS_USED, []); Hub.db().then(d => d?.doc("meta/" + SLOT + "-used").set({ids: []})).catch(e => console.warn(e)); },
  teamCard(name) {
    const t = teamWith(name);
    if (canPick(name)) return {t: "team", opts: S.teams.map(x => [x.id, x.name]), cur: t};
    const H = S.H; if (S.phase === "hive" && t && H.sub === "faceoff") return H.buzz ? {t: "wait", h: H.buzz.t === t && H.buzz.name === name ? "You're up" : `${H.buzz.name} buzzed first`, p: H.buzz.name === name ? "Say your answer out loud." : `They're answering for ${tName(H.buzz.t)}.`, ...(H.buzz.name === name ? {buzz: H.bk} : {})}
      : {t: "buzz", k: buzzKey(), h: H.hush ? "Listen to the host" : H.board.q, on: !H.out?.includes(t), p: H.out?.includes(t) ? `${tName(other(t))} get a go now.` : `You're on ${tName(t)}. Tap as soon as you have an answer.`};
    return {t: "wait", h: t ? `You're on ${tName(t)}` : "Watch the TV", p: t ? (S.phase === "hive" ? "Play out loud with your team. Your buzzer comes back for the next face-off." : "Play out loud with your team. Your phone isn't needed for this game.") : "The game has started. Ask the host to add you to a team."};
  },
  teamInput: (name, m) => { if (VIEW() === "host" && canBuzz(name) && m.k === buzzKey()) (race ||= Phones.buzzRace((who, k) => { if (canBuzz(who) && k === buzzKey()) act("hBuzz", who); }))(m.k, name, m.b); },
  pickTeam: (name, t) => { if (VIEW() === "host" && canPick(name) && ["A", "B"].includes(t) && teamWith(name) !== t) act("joinTeam", name, t); },
  result: () => S.phase === "over" && S.gid ? {k: S.gid, team: true, rows: S.teams.flatMap(t => membersOf(t.id).map(n => ({n, s: +(t.score > 0 && (!S.winner || S.winner === t.id))})))} : null, // a draw is a win for both
  resume: () => S.phase === "links" ? "links" : S.phase === "hive" ? "hive" : false
};
};
window.GN = makeTeamGame("links"); window.HIVE = makeTeamGame("hive");
(() => {
"use strict";
/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const normKey = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const uid = () => Math.random().toString(36).slice(2, 9);
const now = () => Date.now();
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let toastT;
const dock = b => { let d = $("#dock"); if (!d) { d = document.createElement("div"); d.id = "dock"; document.body.append(d); } d.append(b); }; // the host's own strip for its always-there buttons, so they never sit on the page
function toast(msg, ms = 3200) {
  let t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms);
}

/* ---------- particles ---------- */
const FX = (() => {
  let cv = null, cx = null, parts = [], raf = 0, confettiOn = false, dpr = 1;
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function ensure() {
    if (cv && cv.isConnected) return true;
    cv = document.createElement("canvas"); cv.id = "fx"; document.body.append(cv); cx = cv.getContext("2d"); size(); return !!cx;
  }
  function size() { if (!cv) return; dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  addEventListener("resize", size);
  function confettiPiece() {
    const cols = SEASON.confetti;
    return {kind: "link", x: Math.random() * cv.width, y: -30 * dpr, vx: (Math.random() - .5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr, grav: .02 * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .12, s: (10 + Math.random() * 16) * dpr, col: cols[Math.floor(Math.random() * cols.length)], life: 600};
  }
  function loop() {
    raf = 0; if (!cx) return;
    cx.clearRect(0, 0, cv.width, cv.height);
    if (confettiOn && parts.length < 220) for (let i = 0; i < 3; i++) parts.push(confettiPiece());
    const t = performance.now();
    parts = parts.filter(p => {
      if (p.start && t < p.start) return true;
      p.life -= 1; if (p.life <= 0) return false;
      if (p.target) { p.x += (p.target.x - p.x) * .12; p.y += (p.target.y - p.y) * .12; if (Math.abs(p.target.x - p.x) < 4 && Math.abs(p.target.y - p.y) < 4) return false; }
      else { p.vy += p.grav; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; }
      if (p.y > cv.height + 60) return false;
      cx.save(); cx.globalAlpha = Math.min(1, p.life / 30); cx.translate(p.x, p.y); cx.rotate(p.r);
      if (p.kind === "link") { cx.strokeStyle = p.col; cx.lineWidth = p.s * .22; const w = p.s, h = p.s * .6; cx.beginPath(); if (cx.roundRect) cx.roundRect(-w / 2, -h / 2, w, h, h / 2); else cx.rect(-w / 2, -h / 2, w, h); cx.stroke(); }
      else if (p.kind === "shard") { cx.fillStyle = p.col; cx.beginPath(); cx.moveTo(0, -p.s); cx.lineTo(p.s * .5, p.s * .6); cx.lineTo(-p.s * .5, p.s * .4); cx.closePath(); cx.fill(); }
      else { cx.fillStyle = p.col; cx.beginPath(); cx.arc(0, 0, p.s, 0, Math.PI * 2); cx.fill(); }
      cx.restore(); return true;
    });
    if (parts.length || confettiOn) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  return {
    burst(x, y, o = {}) {
      if (reduce() || !ensure()) return;
      for (let i = 0; i < (o.n || 30); i++) {
        const a = Math.random() * Math.PI * 2, sp = (o.speed || 6) * (.4 + Math.random()) * dpr;
        parts.push({kind: o.shard ? "shard" : "spark", x: (x + (Math.random() - .5) * (o.spread || 0)) * dpr, y: y * dpr, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2 * dpr, grav: (o.grav ?? .18) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .3, s: (o.shard ? 6 + Math.random() * 6 : 1.5 + Math.random() * 2.8) * dpr, col: o.colors[Math.floor(Math.random() * o.colors.length)], life: 50 + Math.random() * 40});
      }
      kick();
    },
    stream(x, y, tx, ty, o = {}) {
      if (reduce() || !ensure()) return;
      const t0 = performance.now();
      for (let i = 0; i < (o.n || 10); i++) parts.push({kind: "spark", start: t0 + (o.delay || 0) + i * 22, x: (x + (Math.random() - .5) * 40) * dpr, y: (y + (Math.random() - .5) * 20) * dpr, target: {x: (tx + (Math.random() - .5) * 60) * dpr, y: (ty + (Math.random() - .5) * 30) * dpr}, s: (2 + Math.random() * 2.5) * dpr, col: o.colors[Math.floor(Math.random() * o.colors.length)], life: 120, vx: 0, vy: 0, grav: 0, r: 0, vr: 0});
      kick();
    },
    confetti() { if (reduce() || !ensure()) return; confettiOn = true; kick(); },
    stopConfetti(now) { confettiOn = false; if (now) { parts = []; cx?.clearRect(0, 0, cv.width, cv.height); } },
    get count() { return parts.length; }
  };
})();

/* ---------- sound: a small synth with reverb ---------- */
const AU = window.PARTY_AU ||= {ctx: null, master: null, verb: null, on: false}; // one sound system for every game
function audioInit() {
  if (AU.ctx) return AU.ctx;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  try {
    const ac = new C();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .2;
    const master = ac.createGain(); master.gain.value = .85; master.connect(comp); comp.connect(ac.destination);
    const verb = ac.createConvolver(); const n = Math.floor(ac.sampleRate * 2.4), buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    verb.buffer = buf; const vg = ac.createGain(); vg.gain.value = .32; verb.connect(vg); vg.connect(master);
    Object.assign(AU, {ctx: ac, master, verb}); return ac;
  } catch { return null; }
}
function tone({f = 440, type = "sine", at = 0, dur = .3, g = .2, a = .005, f2 = null, filt = null, wet = .25, detune = 0}) {
  const ac = AU.ctx; if (!AU.on || !ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); o.detune.value = detune;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let node = o;
  if (filt) { const fl = ac.createBiquadFilter(); fl.type = filt.type || "lowpass"; fl.frequency.setValueAtTime(filt.f, t); if (filt.f2) fl.frequency.exponentialRampToValueAtTime(filt.f2, t + dur); fl.Q.value = filt.q || .8; o.connect(fl); node = fl; }
  node.connect(v); v.connect(AU.master); if (wet) { const w = ac.createGain(); w.gain.value = wet; v.connect(w); w.connect(AU.verb); }
  o.start(t); o.stop(t + dur + .05);
}
function noise({at = 0, dur = .3, g = .3, filt = {type: "bandpass", f: 2000, q: 1}, wet = .2, curve = 3}) {
  const ac = AU.ctx; if (!AU.on || !ac) return;
  const t = ac.currentTime + at, n = Math.max(1, Math.floor(ac.sampleRate * dur)), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, curve);
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), v = ac.createGain();
  fl.type = filt.type; fl.frequency.setValueAtTime(filt.f, t); if (filt.f2) fl.frequency.exponentialRampToValueAtTime(filt.f2, t + dur); fl.Q.value = filt.q || 1;
  s.buffer = buf; v.gain.value = g; s.connect(fl); fl.connect(v); v.connect(AU.master); if (wet) { const w = ac.createGain(); w.gain.value = wet; v.connect(w); w.connect(AU.verb); }
  s.start(t);
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const SFX = {
  correct(level = 1) {
    const f = 523.25 * Math.pow(2, PENTA[Math.max(0, Math.min(level, PENTA.length - 1))] / 12);
    tone({f, dur: 1.1, g: .2, wet: .35}); tone({f: f * 2.76, dur: .5, g: .05, wet: .3}); tone({f: f * 2, type: "triangle", dur: .4, g: .06});
    tone({f: f * 1.5, at: .08, dur: 1, g: .14, wet: .4}); tone({f: f * 2, at: .16, dur: .9, g: .08, wet: .45});
    noise({dur: .25, g: .06, filt: {type: "highpass", f: 7000}, wet: .4});
  },
  wrong() {
    noise({dur: .22, g: .5, filt: {type: "bandpass", f: 3200, q: 9}, wet: .3, curve: 4});
    noise({dur: .6, g: .35, filt: {type: "lowpass", f: 900, f2: 120}, wet: .2});
    tone({f: 233, f2: 70, type: "sawtooth", dur: .8, g: .12, filt: {f: 2600, f2: 220}, detune: -14});
    tone({f: 220, f2: 66, type: "sawtooth", dur: .8, g: .12, filt: {f: 2600, f2: 220}, detune: 14});
    tone({f: 60, f2: 38, dur: .6, g: .4, wet: 0});
  },
  bank() {
    [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => tone({f, at: i * .045, dur: .7, g: .1, wet: .45}));
    noise({at: .05, dur: .7, g: .08, filt: {type: "highpass", f: 6500}, wet: .5});
    tone({f: 98, f2: 49, dur: .45, g: .45, wet: 0}); tone({f: 196, type: "triangle", dur: .3, g: .08});
  },
  sting() {
    noise({dur: .55, g: .2, filt: {type: "bandpass", f: 300, f2: 4000, q: 1.4}, wet: .3, curve: .8});
    [130.8, 196, 261.6, 329.6, 392].forEach(f => tone({f, at: .5, type: "sawtooth", dur: 1.6, g: .05, filt: {f: 4000, f2: 600}, wet: .45}));
    tone({f: 65, at: .5, dur: .9, g: .5, f2: 40, wet: 0}); noise({at: .5, dur: .5, g: .18, filt: {type: "lowpass", f: 3000}, wet: .4});
  },
  whoosh() { noise({dur: .6, g: .16, filt: {type: "bandpass", f: 500, f2: 3200, q: 1.2}, wet: .35, curve: .9}); },
  tick(sec) { const hi = sec <= 5; tone({f: hi ? 1760 : 1320, dur: .06, g: hi ? .16 : .1, wet: .1}); tone({f: hi ? 880 : 660, dur: .09, g: .06, wet: 0}); if (hi) tone({f: 55, dur: .18, g: .35, wet: 0}); },
  buzzer() { [110, 116.5, 164.8, 220].forEach(f => tone({f, type: "sawtooth", dur: 1.3, g: .08, filt: {f: 2200, f2: 500}, wet: .3})); tone({f: 55, dur: 1.2, g: .4, wet: 0}); },
  drumroll() {
    for (let i = 0; i < 26; i++) { const t = 1.8 * Math.pow(i / 26, .8); noise({at: t, dur: .08, g: .1 + i * .008, filt: {type: "bandpass", f: 1800, q: .8}, wet: .2}); }
    tone({f: 70, f2: 32, at: 1.9, dur: 1.6, g: .55, wet: .2}); noise({at: 1.9, dur: 1.2, g: .3, filt: {type: "lowpass", f: 2400, f2: 200}, wet: .5, curve: 1.6});
    [146.8, 174.6, 220].forEach(f => tone({f, at: 1.9, type: "sawtooth", dur: 2.2, g: .05, filt: {f: 1400, f2: 300}, wet: .5}));
  },
  riser() { tone({f: 110, f2: 880, type: "sawtooth", dur: 1.9, g: .06, filt: {f: 400, f2: 5000}, wet: .4}); noise({dur: 1.9, g: .1, filt: {type: "bandpass", f: 400, f2: 6000, q: 1}, wet: .4, curve: .3}); tone({f: 55, at: 1.9, dur: 1.2, g: .5, wet: .2}); },
  fanfare() {
    const ch = [[523.3, 659.3, 784], [587.3, 740, 880], [659.3, 830.6, 987.8], [784, 987.8, 1174.7, 1568]];
    ch.forEach((c, i) => c.forEach(f => tone({f, at: i * .2, type: "sawtooth", dur: i === 3 ? 2.4 : .5, g: .05, filt: {f: 3500, f2: 1500}, wet: .5})));
    [1568, 1975.5, 2349.3, 3136].forEach((f, i) => tone({f, at: .8 + i * .07, dur: 1.4, g: .06, wet: .6}));
    tone({f: 65.4, at: .6, dur: 1.5, g: .5, wet: .2}); noise({at: .6, dur: 1.2, g: .12, filt: {type: "highpass", f: 5000}, wet: .6, curve: 1.5});
  },
  thump() { tone({f: 80, f2: 45, dur: .5, g: .45, wet: .15}); noise({dur: .3, g: .1, filt: {type: "lowpass", f: 1500}, wet: .3}); }
};
SFX.flip = () => { tone({f: 1400, dur: .08, g: .08, wet: .15}); tone({f: 2100, at: .03, dur: .06, g: .05, wet: .1}); };
SFX.ding = () => { tone({f: 1046.5, dur: 1.2, g: .2, wet: .4}); tone({f: 1568, dur: 1, g: .12, wet: .45}); tone({f: 2093, at: .05, dur: .8, g: .06, wet: .5}); tone({f: 130.8, dur: .5, g: .3, wet: 0}); };
SFX.strike = () => { [98, 103.8, 146.8].forEach(f => tone({f, type: "square", dur: .75, g: .09, filt: {f: 1800, f2: 700}, wet: .2})); tone({f: 55, dur: .5, g: .4, wet: 0}); noise({dur: .3, g: .25, filt: {type: "lowpass", f: 800}, wet: .2}); };
/* ================= the night's leaderboard: every finished game adds up, by player name ================= */
const nth = n => { n = +n || 0; return n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); };
const times = n => n === 2 ? "twice" : `${n} times`;
const NightRules = {
  QUIET: 12 * 36e5, // this long without a finished game means it's a new night
  // what each award counts, the fewest that earns it, the game whose colour it wears (if one game earned it), and how to say it. Shown in this order.
  AWARDS: [
    ["out", "Most voted out", 2, "ll", v => `Voted out ${times(v)}`],
    ["second", "So close", 2, "", v => `2nd place ${times(v)}`],
    ["wordy", "Never lost for words", 5, "sub", v => `${v} answers in Low Air`],
    ["guess", "Best guesser", 2, "bp", v => `Closest ${times(v)} in Ballpark`],
    ["brain", "Biggest brain", 3, "ll", v => `${v} right answers in Loosest Link`],
    ["eye", "Sharpest eye", 3, "sk", v => `Not fooled ${times(v)}`],
    ["artist", "Best artist", 2, "pc", v => `${v} votes in Broken Pencil`],
    ["star", "Main character", 3, "ww", v => `Picked ${times(v)} in Who Would`],
    ["funny", "Funniest", 3, "ha", v => `${v} votes in Last Laugh`],
    ["liar", "Best liar", 3, "wb", v => `${v} friends fooled`]
  ],
  counts: w => Object.fromEntries(NightRules.AWARDS.map(([a]) => [a, w?.[a]]).filter(x => Number.isFinite(x[1]))), // always in one order, so equal results compare equal
  // the most of something wins it. Up to three can share; more than that, or everyone in the room, and it isn't special.
  awards(night) {
    const bare = () => Object.create(null), all = bare(), names = bare(); // a player can be called "constructor"
    for (const x of night.gs) if (!x.off) for (const {n, p, w} of x.rows) { const k = NightRules.key(n); names[k] ??= n; for (const [a, v] of Object.entries({...w, second: +(p === 2)})) (all[a] ||= bare())[k] = (all[a][k] || 0) + v; }
    return NightRules.AWARDS.flatMap(([a, title, least, g, say]) => { const c = all[a] || {}, top = Math.max(0, ...Object.values(c)), who = Object.keys(c).filter(k => c[k] === top); return top >= least && who.length < Math.min(4, Object.keys(names).length) ? [{title, g, names: who.map(k => names[k]), text: say(top) + (who.length > 1 ? " each" : "")}] : []; });
  },
  blank: at => ({gs: [], skip: [], end: false, aw: 0, at}), // aw is the award on the TV, counting from 1
  stale: (night, at) => night.gs.length > 0 && at - night.at > NightRules.QUIET,
  next: (night, at, also = []) => ({...NightRules.blank(at), skip: [...night.skip, ...night.gs.map(x => x.k), ...also].slice(-200)}), // finished games can come back through Undo, so they stay out
  key: n => String(n).normalize("NFKC").toLowerCase().trim(),
  // 3, 2 and 1 for the top three, ties share the place. In a team game everyone on the winning side gets 3. People who shared a seat have the same `by`.
  points: (rows, team) => rows.map(({n, s, w}) => { const place = 1 + new Set(rows.filter(r => r.s > s).map(r => r.by ?? r.n)).size; return {n, p: s > 0 && (!team || place === 1) ? Math.max(0, 4 - place) : 0, w: NightRules.counts(w)}; }),
  // r is what a finished game reports: k names that one game, so a corrected result replaces the old one
  add(night, g, r, at, x2 = false) { // x2: this game counts double
    const key = x => NightRules.key(x.n), best = [...r.rows].sort((a, b) => b.s - a.s), named = r.rows.filter(x => key(x) && best.find(y => key(y) === key(x)) === x); // one name scores once
    if (named.length < (r.team ? 1 : 2) || night.skip.includes(r.k)) return night;
    const rows = NightRules.points(named, r.team), old = night.gs.find(x => x.k === r.k);
    if (old) return JSON.stringify(old.rows) === JSON.stringify(rows) ? night : {...night, gs: night.gs.map(x => x === old ? {...x, rows} : x)};
    const keep = NightRules.stale(night, at) ? NightRules.next(night, at) : night;
    return {...keep, gs: [...keep.gs, {k: r.k, g, rows, off: false, x2}], end: false, aw: 0, at};
  },
  losers(r) { const low = Math.min(...r.rows.map(x => x.s)); return r.rows.every(x => x.s === low) ? [] : r.rows.filter(x => x.s === low && NightRules.key(x.n)).map(x => x.n); }, // who gets the forfeit: nobody if everyone is level
  table(night) {
    const all = new Map();
    for (const x of night.gs) if (!x.off) for (const r of x.rows) { const n = r.n, p = r.p * (x.x2 ? 2 : 1), k = NightRules.key(n), t = all.get(k) || {n, pts: 0, by: []}; all.set(k, {n: t.n, pts: t.pts + p, by: p ? [...t.by, [x.g, p]] : t.by}); }
    const list = [...all.values()].sort((a, b) => b.pts - a.pts);
    return list.map(r => ({...r, place: 1 + list.filter(x => x.pts > r.pts).length, tied: list.some(x => x !== r && x.pts === r.pts)}));
  },
  sane(x) { // it may come back from storage or another window
    const arr = v => Array.isArray(v) ? v : [];
    return {gs: arr(x?.gs).filter(g => g?.k && typeof g.g === "string").map(g => ({k: String(g.k), g: g.g, off: !!g.off, x2: !!g.x2, rows: arr(g.rows).filter(r => typeof r?.n === "string" && Number.isFinite(r.p)).map(({n, p, w}) => ({n, p, w: NightRules.counts(w)}))})), skip: arr(x?.skip).map(String), end: !!x?.end, aw: Number.isInteger(x?.aw) ? x.aw : 0, at: +x?.at || 0};
  }
};
/* ================= forfeits and background music ================= */
// Silly, quick and safe: nothing with drink, touching strangers, phones or anything you'd need to buy.
const DARES = [
  "Sing the chorus of the last song you listened to",
  "Talk like a pirate until the next game ends",
  "Do your best impression of a famous person until someone guesses who",
  "Give the winner a 20-second speech about how great they are",
  "Do ten star jumps while counting backwards",
  "Walk across the room like a model on a runway",
  "Tell a joke. If nobody laughs, tell another",
  "Say the alphabet backwards as far as you can",
  "Dance with no music for 15 seconds",
  "Call the winner \"Your Majesty\" until the next game ends",
  "Act out a film until someone guesses it",
  "Commentate on the room like a nature documentary for 20 seconds",
  "Balance on one leg for 20 seconds, eyes on the ceiling",
  "Sell the room a holiday to your own bedroom",
  "Make up a poem about the person on your left",
  "Hum a song until someone guesses it",
  "Show off your worst dance move",
  "Do an impression of an animal the winner picks",
  "Laugh like a villain, and mean it",
  "Get someone else a snack or a glass of water",
  "Say something nice about everyone in the room",
  "Speak only in questions for one minute",
  "Do a slow-motion replay of how you lost",
  "Tell everyone your most embarrassing harmless story",
  "Pretend to be a waiter and take the room's order",
  "Try to sell the nearest object to the room",
  "Give a weather forecast for this room",
  "Keep a straight face for 30 seconds while everyone tries to break it",
  "Speak in rhyme until the next game starts",
  "Do your best robot for 20 seconds",
  "Explain the rules of a sport you don't understand",
  "Whisper everything until the next game ends",
  "Say a tongue twister three times, fast",
  "Do your best news reader and report on tonight so far",
  "Moonwalk, or give it a good try",
  "Name ten fruits in ten seconds",
  "Sing happy birthday to the winner, whatever day it is",
  "Give yourself a wrestling name and an entrance to match",
  "Apologise to the winner like a politician",
  "Pretend to be a statue until someone makes you laugh",
  "Describe your day like a film trailer",
  "Clap for the winner every time they speak, until the next game starts"
];
const pickDare = (list, used) => { // nothing comes back until the list has run out, and never twice in a row
  const left = list.filter(d => !used.includes(d)), rest = left.length ? left : list.filter(d => d !== used.at(-1)), from = rest.length ? rest : list, text = from[Math.floor(Math.random() * from.length)];
  return {text, used: [...(left.length ? used : []), text]};
};
// One quiet loop per game, all in C so it sits under the other sounds. prog is a chord a bar; the rest are eight steps:
// arp digits pick a note of the chord, drum is k for kick, s for snare, h for hat. oct is how high the tune sits.
const TUNES = {
  home: {bpm: 92, prog: [0, 5, 3, 4], bass: "x...x.x.", arp: "..2..1.3", drum: "k.h.s.h.", oct: 2, wave: "triangle", len: .5}, // lounge
  ll: {bpm: 108, prog: [5, 5, 3, 4], bass: "x.xx.xx.", arp: "0.0.2.0.", drum: "k.k.s.k.", oct: 2, wave: "square", len: .1}, // a ticking quiz clock
  links: {bpm: 78, prog: [0, 4, 5, 3], bass: "x.......", arp: "0123....", drum: "........", oct: 2, wave: "triangle", len: .9}, // climbing a ladder
  hive: {bpm: 118, prog: [0, 3, 0, 4], bass: "x.x.x.x.", arp: ".2.2.3.1", drum: "khshkhsh", oct: 2, wave: "triangle", len: .14}, // game show
  sub: {bpm: 60, prog: [5, 3, 5, 4], bass: "x.......", arp: "0..2..1.", drum: "........", oct: 1, wave: "sine", len: 1.8}, // under water
  bb: {bpm: 122, prog: [0, 3, 1, 4], bass: "x..xx...", arp: "0.12.3.2", drum: "k.hsk.sh", oct: 2, wave: "triangle", len: .22}, // quiz show
  bp: {bpm: 100, prog: [0, 1, 4, 0], bass: "x..x..x.", arp: "..1.2...", drum: "k..hs..h", oct: 2, wave: "triangle", len: .2},
  wb: {bpm: 84, prog: [5, 1, 4, 0], bass: "x..x.x.x", arp: ".0.1.2.1", drum: "..h...h.", oct: 1, wave: "triangle", len: .3}, // smoky jazz
  ha: {bpm: 132, prog: [0, 5, 1, 4], bass: "x.x.x.x.", arp: ".1.2.1.3", drum: "k.s.k.s.", oct: 2, wave: "square", len: .06}, // clown car
  sk: {bpm: 76, prog: [3, 0, 3, 4], bass: "x.....x.", arp: "0.2.3.2.", drum: "h.......", oct: 2, wave: "sine", len: .8}, // music box
  ww: {bpm: 96, prog: [0, 5, 0, 5], bass: "x..x.x..", arp: "3..2..1.", drum: "k.hks.h.", oct: 1, wave: "square", len: .18}, // strut
  pc: {bpm: 112, prog: [0, 0, 3, 4], bass: "x...x...", arp: "0123.21.", drum: "k.hhs.hh", oct: 2, wave: "triangle", len: .12}, // scribbling
  ol: {bpm: 70, prog: [5, 4, 3, 4], bass: "x.....x.", arp: "...2...1", drum: "....s...", oct: 1, wave: "sine", len: 1.1}, // interrogation
  im: {bpm: 88, prog: [5, 5, 1, 4], bass: "xx....xx", arp: "...0.1..", drum: "k.....h.", oct: 1, wave: "square", len: .1}, // tiptoeing
  // The lobby at Christmas: Jingle Bells, Deck the Halls, Good King Wenceslas, all long out of copyright. One letter a step (g a b are below c, capitals above f, # is F sharp), - holds the note
  christmas: {bpm: 104, chords: "0000304400003040004000404044003000300030003040030", song: "e-e-e--- e-e-e--- e-G-c--d e------- f-f-f--f f-e-e-ee e-d-d-e- d---G--- e-e-e--- e-e-e--- e-G-c--d e------- f-f-f--f f-e-e-ee G-G-f-d- c-------" +
    " G--fe-d- c-d-e-c- defde--d c-b-c--- G--fe-d- c-d-e-c- defde--d c-b-c--- d--ef-d- e--fG-d- e#G-ABC- B-A-G--- G--fe-d- c-d-e-c- AAAAG--f e-d-c---" +
    " c-c-c-d- c-c-g--- a-g-a-b- c---c--- c-c-c-d- c-c-g--- a-g-a-b- c---c--- G-f-e-d- e-d-c--- a-g-a-b- c---c--- g-g-a-b- c-c-d--- G-f-e-d- c---f--- c-------"}
};
const notesAt = (t, i) => {
  const s = i % 8, root = t.song ? +t.chords[Math.floor(i / 8) % t.chords.length] : t.prog[Math.floor(i / 8) % 4], out = [], hz = (d, oct) => 65.41 * 2 ** (oct + Math.floor(d / 7) + [0, 2, 4, 5, 7, 9, 11][d % 7] / 12);
  if (t.song) {
    const all = t.song.replaceAll(" ", ""), at = i % all.length, up = {g: -5, a: -3, b: -1, c: 0, d: 2, e: 4, f: 5, "#": 6, G: 7, A: 9, B: 11, C: 12}[all[at]];
    if (up !== undefined) out.push({tune: 1, f: 523.25 * 2 ** (up / 12), type: "triangle", dur: /^.-*/.exec(all.slice(at))[0].length * 30 / t.bpm + .25, g: .028, wet: .45});
    if (s % 4 === 0) out.push({f: hz(root, 0), type: "triangle", dur: .45, g: .05, wet: .1});
    if (s % 4 === 2) for (const d of [2, 4]) out.push({f: hz(root + d, 1), type: "sine", dur: .3, g: .02, wet: .2});
    if (s % 2 === 0) out.push({dur: .07, g: .008, filt: {type: "highpass", f: 7000, q: 1}, wet: .2}); // sleigh bells
    return out;
  }
  if (t.bass[s] === "x") out.push({f: hz(root, 0), type: "triangle", dur: .4, g: .06, wet: .1});
  if (t.arp[s] !== ".") out.push({f: hz(root + [0, 2, 4, 7][t.arp[s]], t.oct), type: t.wave, dur: t.len, g: t.wave === "square" ? .012 : .03, wet: .4});
  if (t.drum[s] !== ".") out.push({k: {f: 120, f2: 50, dur: .16, g: .06, wet: 0}, s: {dur: .12, g: .03, filt: {type: "bandpass", f: 1800, q: .7}, wet: .1}, h: {dur: .05, g: .02, filt: {type: "highpass", f: 7000, q: 1}, wet: 0}}[t.drum[s]]);
  return out;
};
const Music = (() => {
  let key = null, i = 0, next = 0;
  return {tick(k) { // called ten times a second: keeps the next third of a second lined up, so stopping is almost instant
    if (!k || !AU.on || AU.ctx?.state !== "running") { key = null; return; }
    const at = AU.ctx.currentTime, t = TUNES[k]; if (k !== key) { key = k; i = 0; next = at + .2; } if (next < at) next = at;
    for (; next < at + .35; next += 30 / t.bpm) { for (const n of notesAt(t, i)) (n.filt ? noise : tone)({...n, at: next - at}); i++; }
  }};
})();
/* ================= phone link: players' phones talk to the host through free public relays (MQTT over WebSocket).
   The join link carries the host's public key. Each phone makes its own key pair, so every phone has a private
   channel with the host: the relay and the other phones see only scrambled bytes. ================= */
// shortcut: these relays are free and come with no uptime promise, run your own broker if this is ever more than a party.
const RELAYS = ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"];
const b64u = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const utf8 = s => new TextEncoder().encode(s), EC = {name: "ECDH", namedCurve: "P-256"}, MAX_MSG = 8192;
const mqStr = s => { const b = utf8(s); return [b.length >> 8, b.length & 255, ...b]; };
const mqPacket = (type, body) => { const len = []; let n = body.length; do { len.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); return new Uint8Array([type, ...len, ...body]); };
/* one topic to listen on, the same traffic on every relay; messages are deduplicated by their counter further up */
function relayGroup({urls = RELAYS, WS = WebSocket, topic, onData, onState = () => {}}) {
  let closed = false; const socks = [], kept = {};
  const live = () => socks.filter(s => s.ok).length;
  const open = i => {
    if (closed) return;
    const s = socks[i] = {ok: false, tries: socks[i]?.tries || 0, at: Date.now()}; let buf = new Uint8Array(0);
    const put = (t, b) => { if (s.ws.readyState === 1) s.ws.send(mqPacket(t, b)); };
    const down = () => { if (s.dead) return; s.dead = true; s.ok = false; clearInterval(s.ping); onState(live()); if (!closed) s.retry = setTimeout(() => open(i), Math.min(15000, 500 * 2 ** s.tries++)); };
    s.down = down; s.put = put;
    try { s.ws = new WS(urls[i], "mqtt"); } catch { return down(); }
    s.ws.binaryType = "arraybuffer"; s.ws.onclose = s.ws.onerror = down;
    s.ws.onopen = () => put(0x10, [...mqStr("MQTT"), 4, 2, 0, 40, ...mqStr("g" + b64u(crypto.getRandomValues(new Uint8Array(12))))]);
    s.ws.onmessage = e => {
      s.at = Date.now(); const add = new Uint8Array(e.data), all = new Uint8Array(buf.length + add.length); all.set(buf); all.set(add, buf.length); buf = all;
      for (;;) {
        let i2 = 1, n = 0, m = 1, b; if (buf.length < 2) return;
        do { if (i2 >= buf.length) return; b = buf[i2++]; n += (b & 127) * m; m *= 128; } while (b & 128 && i2 < 5);
        if (n > MAX_MSG * 2) return s.ws.close(); if (buf.length < i2 + n) return;
        const t = buf[0] >> 4, body = buf.slice(i2, i2 + n); buf = buf.slice(i2 + n);
        if (t === 2 && body[1] === 0) put(0x82, [0, 1, ...mqStr(topic), 0]);
        else if (t === 9) { if (body[2] === 128) { s.ws.close(); return; } s.ok = true; s.tries = 0; for (const [t, d] of Object.entries(kept)) put(0x31, [...mqStr(t), ...d]); onState(live()); }
        else if (t === 3) onData(body.slice(2 + body[0] * 256 + body[1]));
      }
    };
    s.ping = setInterval(() => { if (Date.now() - s.at > 35000) { try { s.ws.close(); } catch {} down(); } else put(0xC0, []); }, 12000);
  };
  urls.forEach((_, i) => open(i));
  return {
    publish(to, data) { const body = [...mqStr(to), ...data]; for (const s of socks) if (s.ok) s.put(0x30, body); },
    keep(to, data) { kept[to] = data; for (const s of socks) if (s.ok) s.put(0x31, [...mqStr(to), ...data]); }, // the relay hands it to anyone who subscribes later
    wake() { socks.forEach((s, i) => { if (s.dead || Date.now() - s.at > 20000) { clearTimeout(s.retry); try { s.ws?.close(); } catch {} s.dead = true; clearInterval(s.ping); open(i); } }); },
    close() { closed = true; for (const s of socks) { clearTimeout(s.retry); clearInterval(s.ping); try { s.ws?.close(); } catch {} } }
  };
}
async function linkKeys(saved) {
  if (saved) { const pub = unb64u(saved.pub); return {priv: await crypto.subtle.importKey("jwk", saved.jwk, EC, true, ["deriveBits"]), pub, saved}; }
  const k = await crypto.subtle.generateKey(EC, true, ["deriveBits"]), pub = new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey));
  return {priv: k.privateKey, pub, saved: {pub: b64u(pub), jwk: await crypto.subtle.exportKey("jwk", k.privateKey)}};
}
/* a private two-way channel with one other side: separate keys each way, and a rising counter so nothing can be replayed */
async function linkChannel(priv, theirPub, room, mine, theirs) {
  const pk = await crypto.subtle.importKey("raw", theirPub, EC, false, []);
  const base = await crypto.subtle.importKey("raw", await crypto.subtle.deriveBits({name: "ECDH", public: pk}, priv, 256), "HKDF", false, ["deriveKey"]);
  const key = (dir, use) => crypto.subtle.deriveKey({name: "HKDF", hash: "SHA-256", salt: utf8(room), info: utf8("gn1 " + dir)}, base, {name: "AES-GCM", length: 256}, false, [use]);
  const out = await key(mine, "encrypt"), inn = await key(theirs, "decrypt"); let sent = 0, seen = 0;
  return {
    async seal(m) { sent = Math.max(sent + 1, Date.now()); const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({name: "AES-GCM", iv}, out, utf8(JSON.stringify({n: sent, m})))); return [...iv, ...ct]; },
    async open(u8) { const {n, m} = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: "AES-GCM", iv: u8.slice(0, 12)}, inn, u8.slice(12)))); if (!(n > seen)) throw "old"; seen = n; return m; }
  };
}
/* a six-letter room code. It is a slow hash of the host's key, so a phone can check that the room it finds under a code
   is really that host's, and making a fake room with someone else's code costs years of computing */
const CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ";
async function roomCode(room, pub) {
  const k = await crypto.subtle.importKey("raw", utf8(room + "." + pub), "PBKDF2", false, ["deriveBits"]);
  const b = new Uint8Array(await crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: utf8("gn1 code"), iterations: 200000}, k, 64));
  let n = b.reduce((a, x) => a * 256n + BigInt(x), 0n), out = "";
  for (let i = 0; i < 6; i++) { out += CODE_ABC[Number(n % 24n)]; n /= 24n; }
  return out;
}
async function findRoom(code, {WS, urls, wait = 9000} = {}) {
  code = String(code).toUpperCase().replace(/[^A-Z]/g, "");
  if (!/^[A-HJ-NP-Z]{6}$/.test(code)) return null;
  return new Promise(done => {
    let over = false; const end = v => { if (over) return; over = true; clearTimeout(t); g.close(); done(v); }, t = setTimeout(() => end(null), wait);
    const g = relayGroup({urls, WS, topic: `gn1/code/${code}`, onData: linkQueue(async d => {
      const m = /^([\w-]{16})\.([\w-]{87})$/.exec(new TextDecoder().decode(d)); if (!m) return;
      if (await roomCode(m[1], m[2]) === code) end({room: m[1], pub: m[2]});
    })});
  });
}
const phoneId = async pub => b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", pub)).slice(0, 9));
// one at a time, in order; anything that doesn't decrypt is dropped without a word
const linkQueue = fn => { let q = Promise.resolve(), n = 0; return d => { if (d.length > MAX_MSG || n > 300) return; n++; q = q.then(() => fn(d)).catch(() => {}).then(() => { n--; }); }; };
async function linkHost({saved, onMsg, onState, WS, urls}) {
  const keys = await linkKeys(saved?.keys), room = saved?.room || b64u(crypto.getRandomValues(new Uint8Array(12))), chans = new Map();
  const relay = relayGroup({urls, WS, topic: `gn1/${room}/h`, onState, onData: linkQueue(async d => {
    const pub = d.slice(0, 65), id = await phoneId(pub); let c = chans.get(id);
    if (!c) { if (chans.size >= 200) return; c = await linkChannel(keys.priv, pub, room, "h2p", "p2h"); }
    const m = await c.open(d.slice(65)); chans.set(id, c); onMsg(id, m);
  })});
  return {room, pub: b64u(keys.pub), saved: {room, keys: keys.saved}, announce: code => relay.keep(`gn1/code/${code}`, [...utf8(room + "." + b64u(keys.pub))]), async send(id, m) { const c = chans.get(id); if (c) relay.publish(`gn1/${room}/${id}`, await c.seal(m)); }, wake: relay.wake, close: relay.close};
}
async function linkPhone({room, pub, saved, onMsg, onState, WS, urls}) {
  const keys = await linkKeys(saved), pid = await phoneId(keys.pub), c = await linkChannel(keys.priv, unb64u(pub), room, "p2h", "h2p");
  const relay = relayGroup({urls, WS, topic: `gn1/${room}/${pid}`, onState, onData: linkQueue(async d => onMsg(await c.open(d)))});
  return {pid, saved: keys.saved, async send(m) { relay.publish(`gn1/${room}/h`, [...keys.pub, ...await c.seal(m)]); }, wake: relay.wake, close: relay.close};
}
/* ================= Last Laugh, Odd Sketch and Who Would: three party games on everyone's own phone ================= */
const PartyRules = {
  // Last Laugh: a point for every vote, 2 more for the favourite (ties share it)
  laugh(votes) { const n = {}; for (const [v, a] of Object.entries(votes)) if (v !== a) n[a] = (n[a] || 0) + 1; const top = Math.max(0, ...Object.values(n)); return Object.fromEntries(Object.entries(n).map(([id, x]) => [id, x + (x === top ? 2 : 0)])); },
  // Odd Sketch: 2 for spotting the odd one, and the odd one gets 1 for every other player who picked someone else
  sketch(odd, votes) { const p = {}; for (const [v, t] of Object.entries(votes)) { if (t === odd) p[v] = (p[v] || 0) + 2; else if (v !== odd) p[odd] = (p[odd] || 0) + 1; } return p; },
  // Who Would: 2 for everyone who picked the most-picked person, if at least two people agreed
  would(votes) { const n = {}; for (const t of Object.values(votes)) n[t] = (n[t] || 0) + 1; const top = Math.max(0, ...Object.values(n)); return top < 2 ? {} : Object.fromEntries(Object.entries(votes).filter(([, t]) => n[t] === top).map(([v]) => [v, 2])); },
  // A drawing is strokes of points on a 512 grid, three characters a point, strokes split by a dot. It has to fit in one phone message.
  ABC: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", MAX: 5400,
  pack: strokes => strokes.map(s => s.map(([x, y]) => { const n = x * 512 + y, A = PartyRules.ABC; return A[n >> 12] + A[n >> 6 & 63] + A[n & 63]; }).join("")).join("."),
  unpack(code) { if (typeof code !== "string" || code.length > PartyRules.MAX || !/^([\w-]{3})+(\.([\w-]{3})+)*$/.test(code)) return null;
    return code.split(".").map(s => s.match(/.{3}/g).map(c => { const n = [...c].reduce((a, ch) => a * 64 + PartyRules.ABC.indexOf(ch), 0); return [n >> 9, n & 511]; })); },
  path: code => (PartyRules.unpack(code) || []).map(s => s.length === 1 ? `M${s[0].join(" ")}h.1` : s.map((p, i) => (i ? "L" : "M") + p.join(" ")).join("")).join("")
};
const ImpostorRules = {
  // Everyone in a random order. Five or fewer go round twice. The impostor may have to start, or the first person would always be innocent.
  order(ids, rnd) { const out = [], rest = [...ids]; while (rest.length) out.push(rest.splice(Math.floor(rnd() * rest.length), 1)[0]); return ids.length < 6 ? [...out, ...out] : out; },
  // word is null for the impostor, who must not find out from an error that they've guessed it
  clue(raw, said, word) {
    const text = String(raw ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 20).trim(), key = s => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), c = key(text), same = w => c === w || c === w + "s" || c + "s" === w;
    if (!c) return {why: "Type a word."}; if (/\s/.test(text)) return {why: "One word only."};
    if (word && [word.replace(/ /g, ""), ...word.split(" ")].some(w => same(key(w)))) return {why: "You can't say the word itself."};
    return said.some(x => key(x.text) === c) ? {why: "Someone already said that."} : {text};
  }
};
/* ================= everyone's own phone (GitHub version only): the host keeps the roster and sends each phone one
   small "card" saying what to show; the phone sends back one action at a time ================= */
const nameKey = s => String(s).normalize("NFKC").toLowerCase().trim();
const cleanName = s => (typeof s === "string" ? s : "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14).trim();
// Two sites: the host and TV use the main address, players use /play/
const ON_PLAY = /\/play\/(index\.html)?$/.test(location.pathname), SITE = () => location.href.split("#")[0].replace(/play\/(index\.html)?$/, "");
const playURL = () => new URL("play/", SITE()).href, playShort = () => playURL().replace(/^https?:\/\//, "").replace(/\/$/, "");
const joinHash = () => { const m = /^#j=([\w-]{16})\.([\w-]{87})$/.exec(location.hash); return m && {room: m[1], pub: m[2]}; };
const CHEERS = ["Ha ha", "No way", "Robbed", "Well played"]; // small stickers a phone can put on the TV
// The earliest thumb wins, not the fastest connection: each phone says when it was tapped, on the host's clock. A time that can't be right counts from when it arrived.
const buzzFirst = (all, open) => {
  const when = x => x.at >= open && x.at <= x.got ? x.at : x.got;
  return [...all].sort((a, b) => when(a) - when(b))[0].who;
};
const buzzRace = done => { let key = null, all = []; return (k, who, at, open = 0) => { if (k !== key) { key = k; all = []; } if (all.some(x => x.who === who)) return; all.push({who, at, got: now()}); if (all.length === 1) setTimeout(() => { if (key !== k) return; key = null; done(buzzFirst(all, open), k); }, 300); }; }; // a short wait lets slower phones be heard
window.Phones = (() => {
  const LS = "gn-room", MAX = 30, HERE = 20000; let link = null, room = null, roster = [], live = 0, started = false; const seen = {}, last = {}, dlg = document.createElement("dialog");
  dlg.id = "phones"; dlg.setAttribute("aria-labelledby", "phones-h"); document.body.append(dlg);
  let code = "";
  const save = () => lsSet(LS, {...room, roster, code});
  const url = () => room && `${playURL()}#j=${room.room}.${room.keys.pub}`;
  const r = pid => roster.find(x => x.pid === pid), here = x => now() - (seen[x.pid] || 0) < HERE;
  const mod = () => Hub.view() === "host" ? Hub.mod() : null, gid = () => Hub.game();
  const owner = (g, id) => roster.find(x => x.seats[g] === id);
  function bind(x) { // give this phone a player in the game that's on
    const m = mod(), g = gid(); if (!m?.seats) return null;
    const all = m.seats(), cur = x.seats[g]; if (cur && all.some(p => p.id === cur)) return cur;
    const free = all.filter(p => !owner(g, p.id)), same = free.find(p => nameKey(p.name) === nameKey(x.name) && nameKey(x.name));
    if (same) x.seats[g] = same.id;
    else if (cur === undefined && (m.lobby() || m.canJoin)) x.seats[g] = m.addSeat(x.name) || null; // added once; a row the host deletes stays deleted
    else if (cur) x.seats[g] = null; else return null;
    save(); return x.seats[g];
  }
  /* reactions: straight from the phone to the TV window, never saved */
  const cheerOK = m => lsGet("gn-cheer") !== false && !!m?.cheer?.(), cheered = {}, order = {}; let cheerBC = null; try { cheerBC = new BroadcastChannel("party-cheer"); } catch {}
  function cheer(x, i) { if (!Number.isInteger(i) || !CHEERS[i] || now() - (cheered[x.pid] || 0) < 1200 || !cheerOK(mod())) return; cheered[x.pid] = now(); cheerBC?.postMessage({i, name: x.name}); }
  if (cheerBC) cheerBC.onmessage = e => { if (Hub.view() !== "screen" || !CHEERS[e.data?.i]) return; let box = $("#cheers"); if (!box) { box = document.createElement("div"); box.id = "cheers"; box.setAttribute("aria-hidden", "true"); document.body.append(box); }
    if (box.children.length > 7) box.firstChild.remove(); const s = document.createElement("div"); s.style.left = 4 + Math.random() * 78 + "%"; s.innerHTML = `${CHEERS[e.data.i]}<small>${esc(cleanName(e.data.name))}</small>`; box.append(s); setTimeout(() => s.remove(), 2800); };
  function card(x) {
    const m = mod(), g = gid();
    if (How.on()) return {t: "wait", h: "Watch the TV", p: "The host is explaining how to play."};
    if (!m) return Hub.nightCard(x.name) || {t: "wait", h: "You're in", p: "The host is picking a game. Keep this page open."};
    if (!m.seats) return m.teamCard ? m.teamCard(x.name) : {t: "wait", h: "No phone needed", p: "This game is played out loud."};
    const id = bind(x); if (id) { const c = m.card(id); return c.done || c.t === "wait" ? {...c, ...m.extra?.(id), ...(c.t === "wait" && cheerOK(m) ? {cheer: 1} : {})} : c; }
    const free = m.seats().filter(p => !owner(g, p.id));
    return free.length ? {t: "pick", opts: free.map(p => [p.id, p.name])} : {t: "wait", h: "This game has started", p: "Your name isn't in it. You'll join when the next one is set up."};
  }
  function push(x, force) {
    const m = mod(), c = card(x); if (!How.on() && (!m || m.lobby?.() || c.t === "team") && ["wait", "team"].includes(c.t)) c.guide = 1; // nothing to play yet, so the phone can show how the games work
    const left = c.left, s = JSON.stringify({...c, left: 0}), l = last[x.pid];
    if (!force && l && l.s === s && now() - l.at < (c.ink ? 8000 : 3000)) return;
    last[x.pid] = {s, at: now()}; link?.send(x.pid, {...c, name: x.name, left, g: gid() || ""});
  }
  function onMsg(pid, m) {
    if (!m || typeof m !== "object") return; let x = r(pid);
    if (!x) {
      if (m.a !== "join") return void link.send(pid, {t: "join"});
      const name = cleanName(m.name);
      if (!nameKey(name)) return void link.send(pid, {t: "join", msg: "Type your name."});
      if (roster.some(y => nameKey(y.name) === nameKey(name))) return void link.send(pid, {t: "join", msg: "Another phone already has that name. Pick a different one, or ask the host to remove the old phone."});
      if (roster.length >= MAX) { const old = roster.filter(y => !here(y)).sort((a, b) => (seen[a.pid] || 0) - (seen[b.pid] || 0))[0]; if (old) roster = roster.filter(y => y !== old); } // forget a phone from an earlier night
      if (roster.length >= MAX) return void link.send(pid, {t: "join", msg: "The room is full."});
      roster.push(x = {pid, name, seats: {}}); save();
    }
    seen[pid] = now();
    if (m.a === "sync" && Number.isFinite(m.t)) return void link.send(pid, {sync: [m.t, now()]}); // lets the phone line its clock up with this one
    if (m.a === "seat" && typeof m.id === "string" && !bind(x)) { // one phone, one player: nobody votes twice
      const g = gid(), md = mod(); if (md?.seats?.().some(p => p.id === m.id) && !owner(g, m.id)) { x.seats[g] = m.id; save(); } }
    if (m.a === "team" && typeof m.id === "string") { const md = mod(); md?.pickTeam?.(md.seats ? bind(x) : x.name, m.id); }
    if (m.a === "cheer") return cheer(x, m.i);
    if (m.a === "act" || m.a === "undo") { // both get sent again until they land, so a late copy of an old one must not undo a newer one
      const id = bind(x), n = Number.isFinite(m.n) ? m.n : 0, o = order[pid] ||= {act: 0, undo: 0};
      if (m.a === "act" && !mod()?.seats) return void mod()?.teamInput?.(x.name, m); // a team game knows players by name
      if (id && (m.a === "undo" ? n > o.act : !n || n > o.undo)) { o[m.a] = Math.max(o[m.a], n); if (m.a === "act") mod().input(id, m); else mod().undo?.(id, m.k); } }
    push(x, m.a !== "hi" || !!m.need);
  }
  async function start() {
    if (started) return; started = true;
    if (!window.isSecureContext) return toast("Phones need the https address of this page.", 8000);
    const s = lsGet(LS); roster = Array.isArray(s?.roster) ? s.roster.filter(x => x?.pid && typeof x.name === "string").map(x => ({...x, name: cleanName(x.name), seats: x.seats || {}})) : [];
    try { link = await linkHost({saved: s?.room && s.keys ? s : null, onMsg, onState: n => { live = n; chip(); }}); }
    catch (e) { try { link = await linkHost({onMsg, onState: n => { live = n; chip(); }}); roster = []; } catch { return toast("This browser can't connect phones."); } }
    room = link.saved; code = await roomCode(room.room, room.keys.pub); link.announce(code); save(); chip(); Hub.render();
    setInterval(tick, 250);
  }
  let n = 0;
  function tick() { for (const x of roster) if (here(x)) push(x); if (++n % 4 === 0) chip(); }
  function chip() { // a button that stays put in every game on the host screen
    if (Hub.view() !== "host") return; let b = $("#phonechip");
    if (!b) { b = document.createElement("button"); b.id = "phonechip"; b.className = "tbtn"; b.onclick = open; dock(b); }
    const t = live ? `Phones: ${roster.filter(here).length} of ${roster.length}` : "Phones: connecting"; if (b.textContent !== t) b.textContent = t;
    if (dlg.open) list();
  }
  function qr(text) { const q = qrcode(0, "L"); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="QR code to join" shape-rendering="crispEdges"><rect x="-4" y="-4" width="${n + 8}" height="${n + 8}" fill="#fff"/><path d="${d}" fill="#0f0f10"/></svg>`; }
  function list() {
    const h = roster.map(x => `<div><span>${esc(x.name)}</span><span>${here(x) ? "connected" : "not connected"} <button class="pick" data-kick="${esc(x.pid)}" aria-label="Remove ${esc(x.name)}'s phone">Remove</button></span></div>`).join("") || `<p class="note">Nobody has joined yet.</p>`, e = dlg.querySelector(".histlist");
    if (e && e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  }
  const cheerText = () => lsGet("gn-cheer") === false ? "Reactions on the TV are off. Turn on" : "Reactions on the TV are on. Turn off";
  function open() {
    if (!room) return;
    dlg.innerHTML = `<h2 id="phones-h">Players' phones</h2><div class="joinrow">${qr(url())}<div><p class="note">Scan with the phone's camera, or go to <b>${esc(playShort())}</b> and type <b class="roomcode">${esc(code)}</b>. No app and no account. Use your own name.</p><button class="ghost-cta" data-copy>Copy the link to text it</button></div></div><div class="histlist"></div><p class="note">Anyone with this link can join, so only give it to people playing.</p><button class="ghost-cta" data-cheers>${cheerText()}</button><button class="ghost-cta" data-newroom>New room: removes every phone</button><button class="big-cta" data-close>Done</button>`;
    list(); dlg.showModal();
  }
  function kick(pid) { roster = roster.filter(x => x.pid !== pid); delete last[pid]; delete seen[pid]; save(); link.send(pid, {t: "join", msg: "The host removed this phone. Type your name to come back."}); chip(); }
  dlg.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if ("close" in b.dataset) return dlg.close();
    if (b.dataset.kick) return kick(b.dataset.kick);
    if ("cheers" in b.dataset) { lsSet("gn-cheer", lsGet("gn-cheer") === false); b.textContent = cheerText(); return; }
    if ("copy" in b.dataset) { try { await navigator.clipboard.writeText(url()); b.textContent = "Copied"; } catch { b.textContent = "Couldn't copy. Use the QR code."; } return; }
    if ("newroom" in b.dataset) { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Tap again to remove every phone"; return; } link.close(); try { localStorage.removeItem(LS); } catch {} location.reload(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") link?.wake(); });
  addEventListener("online", () => link?.wake());
  /* the TV runs in the host's browser, so it reads the join link from there */
  const tvQR = () => { const s = lsGet(LS); return s?.room && s.keys?.pub ? `<div class="tvjoin">${qr(`${playURL()}#j=${s.room}.${s.keys.pub}`)}<p>Scan, or go to</p><b class="tvurl">${playShort().split("/").map(esc).join("/<wbr>")}</b><p>and type</p><b class="tvcode">${esc(s.code || "")}</b></div>` : ""; };
  function tvJoin(show) { let e = $("#tvjoin"); document.body.classList.toggle("tvj", !!show && !!lsGet(LS)?.room); if (!show) return e?.remove(); if (!e) { e = document.createElement("div"); e.id = "tvjoin"; document.body.append(e); } const s = (lsGet(LS)?.room || "") + (lsGet(LS)?.code || ""); if (e.dataset.r !== s) { e.dataset.r = s; e.innerHTML = tvQR(); } }
  return {start, tvJoin, buzzRace, has: (g, id) => { const x = owner(g, id); return !!x && here(x); }, qrPanel: () => room ? qr(url()) : "", flush: () => tick(), code: () => code, get roster() { return roster; }};
})();
/* ================= the player's phone ================= */
window.Play = (() => {
  const app = $("#app-hub"); let link, c = null, until = 0, live = 0, at = 0, sent = null, sel = null, key = "", j, err = "", typed = "", wl = null, cheerAt = 0, guide = null, shown = ""; // guide: null is closed, "" is the list of games, or one game
  const send = m => link?.send(m);
  const act = m => { sent = {...m, a: "act", k: c.k, n: now(), at: now()}; send(sent); draw(); };
  let offset = 0, bestRtt = 1e9;
  function onMsg(m) {
    if (Array.isArray(m?.sync)) { const [t, h] = m.sync.map(Number), rtt = now() - t; if (rtt >= 0 && rtt < bestRtt) { bestRtt = rtt; offset = h - (t + rtt / 2); } return; } // keep the fastest round trip
    if (!m || typeof m !== "object") return; at = now(); if (!Object.hasOwn(GAMES, m.g)) m.g = "";
    const reading = guide !== null;
    const before = JSON.stringify({...c, left: 0}), after = JSON.stringify({...m, left: 0});
    if (Number.isFinite(m.left)) until = now() + m.left; else until = 0;
    if (bestRtt === 1e9 && m.t !== "join") send({a: "sync", t: now()}); // the host only answers phones that have joined
    const buzzed = c?.buzz; c = m; if (c.k + c.t !== key) { key = c.k + c.t; sent = sel = guide = null; typing = {}; ink = []; if (["num", "text", "three", "draw", "choose", "vote"].includes(c.t) && !c.done || c.on) navigator.vibrate?.(120); }
    if (c.buzz && c.buzz !== buzzed) navigator.vibrate?.([120, 80, 120]);
    if (!c.guide) guide = null;
    if (c.t === "join" && c.msg) err = String(c.msg); if (c.t === "wait" || (sent?.a === "undo" ? !c.done : c.done)) sent = sel = null;
    if (c.t !== "join" && c.name) { const s = lsGet("gn-me-" + j.room) || {}; lsSet("gn-me-" + j.room, {...s, name: c.name}); }
    if (before !== after) draw();
    if (reading && guide === null) scrollTo(0, 0); // they may have been far down the rules
  }
  /* drawing: strokes on a 512 grid, short enough to travel in one message */
  let typing = {}, ink = [], pen = false;
  const inkSize = () => ink.reduce((n, s) => n + s.length * 3 + 1, 0);
  function inkPaint() { const x = $("#ink")?.getContext("2d"); if (!x) return; x.clearRect(0, 0, 1024, 1024); x.lineWidth = 14; x.lineCap = x.lineJoin = "round"; x.strokeStyle = "#171717";
    for (const s of ink) { x.beginPath(); x.moveTo(s[0][0] * 2, s[0][1] * 2); s.forEach(p => x.lineTo(p[0] * 2, p[1] * 2)); if (s.length === 1) x.lineTo(s[0][0] * 2 + .1, s[0][1] * 2); x.stroke(); } }
  function inkStart() {
    const cv = $("#ink"), at = e => { const r = cv.getBoundingClientRect(), f = (v, o, w) => Math.max(0, Math.min(511, Math.round((v - o) / w * 511))); return [f(e.clientX, r.left, r.width), f(e.clientY, r.top, r.height)]; };
    const full = () => inkSize() > PartyRules.MAX - 8; pen = false; inkPaint();
    cv.addEventListener("pointerdown", e => { e.preventDefault(); if (full()) return toast("That's all the ink. Undo a line to draw more."); cv.setPointerCapture?.(e.pointerId); pen = true; ink.push([at(e)]); inkPaint(); });
    cv.addEventListener("pointermove", e => { if (!pen) return; const s = ink.at(-1), p = at(e), q = s.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 5) return; if (full()) { pen = false; return toast("That's all the ink. Undo a line to draw more."); } s.push(p); inkPaint(); });
    for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => pen = false);
  }
  const list = v => Array.isArray(v) ? v.slice(0, 40) : [];
  const opts = (o, cls = "") => `<div class="vlist">${o.map(([id, n]) => `<button class="vbtn ${cls}" data-opt="${esc(id)}">${esc(n)}</button>`).join("")}</div>`;
  const under = () => !c || sent || !(c.done || c.t === "wait") ? "" : `${list(c.wait).length ? `<p class="note waiting">Waiting for ${list(c.wait).map(esc).join(", ").replace(/, ([^,]*)$/, " and $1")}</p>` : ""}${Number.isFinite(c.pts) && !c.over ? `<p class="standing"><b>${c.cash ? cash(c.pts) : `${c.pts} point${c.pts === 1 ? "" : "s"}`}</b><span>${c.tied ? "Joint " : ""}${nth(c.place)} of ${+c.of}</span></p>` : ""}${c.cheer ? `<div class="cheer" role="group" aria-labelledby="cheerh"><p class="note" id="cheerh">Send a reaction to the TV</p>${CHEERS.map((x, i) => `<button class="pick" data-cheer="${i}">${x}</button>`).join("")}</div>` : ""}`;
  const upNext = () => GAMES[c.g] ? `Up next: ${GAMES[c.g].name}` : "The host is picking a game";
  function drawGuide() { // rules to read while waiting. It closes by itself as soon as there's something to do
    const h = `<div class="booth guide"><div class="bhead"><b>${guide ? GAMES[guide].name : "The games"}</b></div><p class="note" id="pconn" role="status"></p><p class="note" id="upnext" role="status"></p>${guide ? `<p>${GAMES[guide].how}</p>${How.pages(guide)}<button class="big-cta" data-guide="">See the other games</button>` : `<h2>How the games work</h2><p class="note">Tap a game to see its rules.</p><div class="vlist">${Object.entries(GAMES).map(([k, g]) => `<button class="vbtn" data-guide="${k}" data-c="${k}"><span class="gpic" aria-hidden="true">${ART[k]}</span><span><b>${g.name}</b><small>${g.how}</small></span></button>`).join("")}</div>`}<button class="ghost-cta" data-guideoff>Close the rules</button></div>`;
    app.dataset.g = guide || (GAMES[c.g] ? c.g : ""); if (h !== shown || !app.querySelector(".guide")) app.innerHTML = shown = h; $("#upnext").textContent = upNext(); $("#pconn").textContent = conn(); } // kept out of h, so news from the host never rebuilds the page under a reader
  function openGuide(g) { const from = guide; guide = g; draw(); scrollTo(0, 0); const e = g === null ? $("[data-guide]") : from && !g ? $(`[data-guide="${from}"]`) : app.querySelector(".bhead b"); if (e && !e.matches("button")) e.tabIndex = -1; e?.focus(); }
  function draw() {
    if (guide !== null) return drawGuide();
    if (c?.t === "air") app.dataset.g = "sub";
    if (c?.t === "air") return AirPad.draw(app, c, c.name || "", m => { sent = {...m, a: "act", k: c.k, at: now()}; send(sent); });
    let b; const back = `<button class="ghost-cta" data-back>Go back</button>`, t = c?.t;
    if (!c) b = `<div class="panel"><h2>${live ? "Waiting for the host" : "Connecting"}</h2><p class="note">${live ? "The host needs Game Night open on their laptop." : "This takes a few seconds. If it stays here, try mobile data instead of Wi-Fi."}</p></div>`;
    else if (t === "join") b = `<form class="panel" id="joinform"><h2>What's your name?</h2><label class="note" for="jname">Use the name the host knows you by.</label><input class="fld" id="jname" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="go" value="${esc(typed || lsGet("gn-me-" + j.room)?.name || "")}" ${err ? `aria-describedby="jerr" aria-invalid="true"` : ""}>${err ? `<p class="note lit-red" id="jerr" role="alert">${esc(err)}</p>` : ""}<button class="big-cta">Join</button></form>`;
    else if (t === "team") b = `<div class="panel"><h2>Pick your team</h2><p class="note">${c.cur ? "Tap the other team to switch. The host can move you too." : "Tap the team you're on."}</p><div class="vlist">${list(c.opts).map(([id, n]) => `<button class="vbtn ${id === c.cur ? "on" : ""}" data-opt="${esc(id)}" aria-pressed="${id === c.cur}">${esc(n)}${id === c.cur ? "<small>You're on this team</small>" : ""}</button>`).join("")}</div></div>`;
    else if (t === "buzz") { const soon = c.on ? Math.min(600, (+c.at || 0) - now() - offset) : 0, on = c.on && soon <= 0; if (soon > 0) setTimeout(draw, soon); // every phone wakes up at the same moment
      b = `<h2 class="phq">${esc(c.h)}</h2><button class="buzzer" data-buzz ${on && !sent ? "" : "disabled"}>${sent ? "Buzzed" : on ? "Buzz" : "Wait"}</button><p class="note">${esc(c.p)}</p>`; }
    else if (sent) b = `<div class="panel"><h2>Sending</h2><p class="note">Hold on a second.</p></div>`;
    else if (c.done) b = `<div class="panel"><h2>${t === "vote" ? "Vote cast" : "Locked in"}</h2>${c.mine ? `<p class="mine">${esc(c.mine)}</p>` : ""}<p class="note">${t === "vote" ? "Only the host can see who you picked." : "Look at the TV."}</p>${c.edit ? `<button class="ghost-cta" data-undo>${["vote", "choose"].includes(t) ? "Change my vote" : "Change my answer"}</button>` : ""}</div>`;
    else if (t === "num") b = `<h2 class="phq">${esc(c.q)}</h2><form class="typeans" id="ansform"><input class="fld ansin" id="ansin" inputmode="decimal" autocomplete="off" aria-label="${esc(c.lab || "Your guess")}" placeholder="${esc(c.lab || "Your guess")}${c.unit ? ` (${esc(c.unit)})` : ""}"><button class="big-cta">Lock in</button></form>`;
    else if (t === "text") b = `<h2>${esc(c.h)}</h2><p class="note">${esc(c.p || "")}</p>${c.ink ? `<svg class="seen" viewBox="-12 -12 536 536" role="img" aria-label="The drawing to describe"><path id="seen"/></svg>` : ""}<form class="typeans" id="ansform"><textarea class="fld ansin" id="ansin" rows="3" maxlength="${Math.min(200, +c.max || 80)}" aria-label="Your answer"></textarea><button class="big-cta">Send it</button></form>`;
    else if (t === "three") b = `<h2>Two truths and a lie</h2><form class="typeans" id="threeform">${["Something true", "Something else true", "The lie"].map((l, i) => `<label class="note" for="f${i}">${l}</label><input class="fld three ${i === 2 ? "lie" : ""}" id="f${i}" maxlength="80" autocomplete="off" enterkeyhint="${i === 2 ? "send" : "next"}">`).join("")}<p class="note lit-red" id="threeerr" role="status"></p><button class="big-cta">Send them</button></form>`;
    else if (t === "draw") b = `<h2>${esc(c.h)}</h2><p class="note">${esc(c.p || "")}</p><canvas class="ink" id="ink" width="1024" height="1024" role="img" aria-label="Drawing area. Draw with a finger or the mouse."></canvas><div class="inkbar"><button class="ghost-cta" data-ink="undo">Undo</button><button class="ghost-cta" data-ink="clear">Clear</button></div><button class="big-cta" data-ink="send">Done drawing</button>`;
    else if (t === "choose") b = `<h2>${esc(c.h)}</h2>${c.p ? `<p class="note">${esc(c.p)}</p>` : ""}<div class="vlist">${list(c.opts).map(([i, x]) => `<button class="vbtn" data-opt="${esc(i)}">${esc(x)}</button>`).join("")}</div>`;
    else if (t === "pick") b = `<div class="panel"><h2>Which one is you?</h2><p class="note">Tap your own name.</p>${opts(list(c.opts))}</div>`;
    else if (t === "vote") { const who = list(c.opts).find(o => o[0] === sel); b = who ? `<div class="panel"><h2>Vote ${esc(who[1])} out?</h2><button class="big-cta" data-ok>Cast my vote</button>${back}</div>` : `<div class="panel"><h2>Who should leave ${c.team ? "your team" : "the line"}?</h2>${c.p ? `<p class="note">${esc(c.p)}</p>` : ""}${opts(list(c.opts), "out")}</div>`; }
    else if (c.over) b = `<div class="panel"><h2>${c.place === 1 ? (c.tied ? "You tied for first" : "You won") : `You came ${c.tied ? "joint " : ""}${nth(c.place)}`}</h2><p class="note">Out of ${+c.of} players, with ${c.cash ? cash(+c.pts) : `${+c.pts} point${+c.pts === 1 ? "" : "s"}`}.</p></div>`;
    else b = `<div class="panel">${Number.isInteger(c.diver) ? `<div class="airpic big">${diverSVG(c.diver, c.mood === "out" ? "out" : "calm")}</div>` : ""}<h2>${esc(c.h)}</h2>${c.mine ? `<p class="mine">${esc(c.mine)}</p>` : ""}<p class="note">${esc(c.p)}</p></div>`;
    app.dataset.g = GAMES[c?.g] ? c.g : ""; // the phone takes the colour of the game being played
    app.innerHTML = `<div class="booth"><div class="bhead"><b>${esc(c?.name || "Game Night")}${GAMES[c?.g] ? `<small>${GAMES[c.g].name}</small>` : ""}</b><span class="num" id="ptime">${until && !c.done ? mmss(until - now()) : ""}</span></div><p class="note" id="pconn" role="status">${conn()}</p>${b}${under()}${c?.guide ? `<div class="guidebtns">${GAMES[c.g] ? `<button class="ghost-cta" data-guide="${c.g}">How to play ${GAMES[c.g].name}</button>` : ""}<button class="ghost-cta" data-guide="">${GAMES[c.g] ? "See all the games" : "See how the games work"}</button></div>` : ""}</div>`;
    if (t === "draw" && !sent && !c.done) inkStart();
    for (const [i, v] of Object.entries(typing)) if ($("#" + i)) $("#" + i).value = v; // a dropped connection redraws the page; keep what was typed
    if (["num", "text"].includes(t) && !sent && !c.done) $("#ansin")?.focus();
    if (t === "buzz") $("[data-buzz]:not(:disabled)")?.focus({preventScroll: true});
    if (t === "text" && c.ink && !c.done && !sent) $("#seen")?.setAttribute("d", PartyRules.path(c.ink));
    if (t !== "join") { const h = app.querySelector("h2"); if (h) { h.tabIndex = -1; } }
  }
  const conn = () => !live ? "Reconnecting. Keep this page open." : c && now() - at > 22000 ? "Can't reach the host right now. Still trying." : "";
  async function wake() { try { if (!wl) { wl = await navigator.wakeLock?.request("screen"); wl?.addEventListener("release", () => wl = null); } } catch {} }
  app.addEventListener("input", e => { if (e.target.classList.contains("three")) $("#threeerr").textContent = ""; if (["ansin", "f0", "f1", "f2"].includes(e.target.id)) typing[e.target.id] = e.target.value; });
  app.addEventListener("submit", e => { if (e.target.id === "threeform") { e.preventDefault(); const f = [0, 1, 2].map(i => $("#f" + i)), empty = f.find(x => !x.value.trim()); if (empty) { $("#threeerr").textContent = "Fill in all three."; return empty.focus(); } return act({three: f.map(x => x.value.trim())}); } if (e.target.id === "ansform") { e.preventDefault(); const v = $("#ansin").value.trim().slice(0, 200); if (v && c.t === "num" && BallparkRules.parse(v) == null) return toast("Type a number."); if (v) act({text: v}); return; } if (e.target.id !== "joinform") return; e.preventDefault(); typed = cleanName($("#jname").value); err = nameKey(typed) ? "" : "Type your name."; if (err) return draw(); e.target.querySelector("button").textContent = "Joining"; send({a: "join", name: typed}); });
  const buzz = e => { if (!e.target.closest("[data-buzz]:not(:disabled)") || sent) return false; navigator.vibrate?.(60); act(bestRtt < 1e9 ? {b: now() + offset} : {}); return true; };
  app.addEventListener("pointerdown", buzz); // on the way down: a click only counts when the finger lifts
  app.addEventListener("click", e => {
    if (buzz(e)) return;
    if (!j) return; wake(); const b = e.target.closest("button"), d = b?.dataset; if (!b || !c) return;
    if ("guideoff" in d) return openGuide(null);
    if ("guide" in d) return GAMES[d.guide] || !d.guide ? openGuide(d.guide) : null;
    if (d.ink) { if (d.ink === "undo") ink.pop(); if (d.ink === "clear") ink = []; if (d.ink === "send") return ink.length ? act({ink: PartyRules.pack(ink)}) : toast("Draw something first."); return inkPaint(); }
    if (d.cheer) { if (now() - cheerAt < 1200) return; cheerAt = now(); send({a: "cheer", i: +d.cheer}); b.classList.add("sent"); setTimeout(() => b.classList.remove("sent"), 1200); return; }
    if ("undo" in d) { sent = {a: "undo", k: c.k, n: now(), at: now()}; send(sent); return draw(); }
    if ("back" in d) { sel = null; return draw(); }
    if ("ok" in d) return act({v: sel});
    if (d.opt && c.t === "pick") return send({a: "seat", id: d.opt});
    if (d.opt && c.t === "team") return send({a: "team", id: d.opt});
    if (d.opt && c.t === "choose") return act({pick: +d.opt});
    if (d.opt && c.t === "vote") { sel = d.opt; return draw(); }
  });
  async function start(where) {
    j = where; document.title = "Game Night phone"; draw();
    if (!window.isSecureContext) { app.innerHTML = `<div class="booth"><div class="panel"><h2>Use the https link</h2><p class="note">Ask the host for the link again.</p></div></div>`; return; }
    const me = lsGet("gn-me-" + j.room), go = saved => linkPhone({...j, saved, onMsg, onState: n => { const was = live; live = n; if (n && !was) send({a: "hi", need: 1}); if (!!n !== !!was) draw(); }});
    try { try { link = await go(me?.saved); } catch { link = await go(null); } } catch { app.innerHTML = `<div class="booth"><div class="panel"><h2>That link didn't work</h2><p class="note">Scan the code on the TV again.</p></div></div>`; return; }
    lsSet("gn-me-" + j.room, {...me, saved: link.saved});
    let i = 0; [0, 400, 900, 1500, 2500].forEach(d => setTimeout(() => send({a: "sync", t: now()}), d)); setInterval(() => send({a: "sync", t: now()}), 15000);
    setInterval(() => { if (++i % 3 === 0 && sent && now() - sent.at > 1200) { sent.at = now(); send(sent); } if (i % 10 === 0) { if (sent && now() - sent.at > 1500) { sent.at = now(); send(sent); } else if (i % 20 === 0 || !c) send({a: "hi", need: !c || now() - at > 12000 ? 1 : 0}); }
      if (c?.t === "draw" && !c.done && !sent && ink.length && until && now() > until) act({ink: PartyRules.pack(ink)}); // out of time: send what's there
      const e = $("#ptime"); if (e) { const s = until && !c?.done ? mmss(until - now()) : ""; if (e.textContent !== s) e.textContent = s; e.classList.toggle("low", !!s && until - now() < 6000); }
      const p = $("#pconn"), s = conn(); if (p && p.textContent !== s) p.textContent = s; }, 250);
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && j) { link?.wake(); send({a: "hi", need: 1}); wake(); } });
  addEventListener("online", () => link?.wake());
  addEventListener("hashchange", () => { if (joinHash() || /^#play/.test(location.hash)) location.reload(); });
  /* typing the room code from the TV */
  function enter(pre) {
    document.title = "Join Game Night";
    const last = lsGet("gn-code") || "";
    app.innerHTML = `<div class="booth"><div class="bhead"><b>Game Night</b></div><form class="panel" id="codeform"><h2>Join the game</h2><label class="note" for="rcode">Type the 6 letters on the TV</label><input class="fld codein" id="rcode" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" value="${esc(String(pre || last).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6))}"><p class="note" id="cerr" role="status"></p><button class="big-cta">Join</button></form></div>`;
    const f = $("#codeform"), inp = $("#rcode"), msg = t => $("#cerr").textContent = t;
    inp.addEventListener("input", () => { const v = inp.value.toUpperCase().replace(/[^A-Z]/g, ""); if (v !== inp.value) inp.value = v; msg(""); });
    f.addEventListener("submit", async e => {
      e.preventDefault(); const v = inp.value; if (v.length !== 6) return msg("The code is 6 letters.");
      const b = f.querySelector("button"); b.disabled = true; b.textContent = "Finding the game"; msg("");
      const r = window.isSecureContext ? await findRoom(v) : null;
      if (!r) { b.disabled = false; b.textContent = "Join"; return msg(window.isSecureContext ? "No game with that code right now. Check the TV, and that the host has Game Night open." : "Use the https link."); }
      lsSet("gn-code", v); history.replaceState(null, "", `${location.pathname}#j=${r.room}.${r.pub}`); start(r);
    });
    if (pre && String(pre).length === 6) f.requestSubmit(); else inp.focus();
  }
  return {start, enter};
})();
/* ================= How to play: slides on the TV, the same slide with notes to read out on the host's screen ================= */
// Each slide: h heading, p what the room reads, say what the host says, v a small picture.
const HOW = (() => {
  const own = !!window.Phones, phone = own ? "your phone" : "the shared phone";
  const row = (...x) => `<div class="hv">${x.join("")}</div>`, box = (t, c = "") => `<span class="hv-b ${c}">${t}</span>`, to = `<svg class="hv-to" viewBox="0 0 40 24"><path d="M3 12h32M25 3l10 9-10 9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const tel = (...l) => `<span class="hv-tel">${l.map(x => `<i>${x}</i>`).join("")}</span>`, stack = (...l) => `<span class="hv-stack">${l.join("")}</span>`;
  const word = (w, shown) => `<span class="hv-w">${[...w].map((c, i) => `<i class="${i < shown ? "on" : ""}">${i < shown ? c : ""}</i>`).join("")}</span>`;
  const lungs = n => `<span class="hv-air">${[0, 1, 2].map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
  const doodle = d => `<svg class="hv-pic" viewBox="0 0 100 100"><path d="${d}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const crab = "M30 55a20 14 0 1 0 40 0a20 14 0 1 0-40 0M32 48L18 34M18 34l-6 6M18 34l2-9M68 48l14-14M82 34l6 6M82 34l-2-9M34 66l-10 12M44 69l-4 13M56 69l4 13M66 66l10 12M43 42v-8M57 42v-8";
  const spider = "M36 50a14 14 0 1 0 28 0a14 14 0 1 0-28 0M38 42L20 30L12 40M36 50H16L8 60M38 58L22 70L18 84M62 42l18-12l8 10M64 50h20l8 10M62 58l16 12l4 14";
  return {
    ll: [
      {h: "Answer in turn, build the chain", p: "One at a time, you get a quick question. Every right answer in a row makes the chain worth more.", say: "I'll read a question to one person at a time. Get it right and the chain grows, and each link is worth more than the last one.", v: row(box("10"), to, box("30"), to, box("70"), to, box("130", "on"))},
      {h: "Say \"Bank\" to keep the points", p: "Say it before your question is read. One wrong answer snaps the chain, and anything you didn't bank is gone.", say: "Shout \"Bank\" before I start reading and the points are safe. If you get one wrong first, we lose the whole chain. So do you risk it, or bank it?", v: row(box("70"), to, box("Bank", "gold"), `<span class="hv-or">or</span>`, box("Wrong", "bad"), to, box("0"))},
      {h: "Then vote someone out", p: `When the clock stops, everyone secretly votes on ${phone} for who should leave.`, say: "After each round you vote someone out. Maybe the weakest player, maybe your biggest rival. In team mode, each team votes out one of its own, so keep the player you want in the 1v1.", v: row(tel("Ana", "Ben", "Cat"), to, box("Ben is out", "bad"))},
      {h: "The last two play 1v1", p: "Five questions each for the whole pot. With two teams, the last player from each side plays for both pots.", say: "When two people are left, they get five questions each, and the winner takes every point banked all game. With two teams, it's the last one from each side, and the team that banked more starts one point ahead.", v: row(box("Ana", "on"), `<span class="hv-or">vs</span>`, box("Cat", "on"), to, box("The pot", "gold"))}
    ],
    links: [
      {h: "Every word joins the next", p: "Each word makes a phrase with the word below it: snowball, then ballroom.", say: "This is a ladder of words. Each one goes with the next to make a word or phrase you know. Snow, ball. Ball, room.", v: row(stack(word("SNOW", 4), word("BALL", 4), word("ROOM", 4)))},
      {h: "Pick the top or the bottom", p: "On your turn, choose the next hidden word from the top or from the bottom, then make one guess.", say: "You always work in from an end. Tell me top or bottom, look at the word next to it, and give me one guess as a team.", v: row(stack(word("SNOW", 4), word("BALL", 1), word("ROOM", 0), word("SERVICE", 7)))},
      {h: "Fewer letters, more points", p: "A word is worth 10 points for every letter still hidden. Guess wrong or run out of time and it's the other team's turn.", say: "Guess early for big points. If you're wrong, another letter appears and the other team gets a go.", v: row(word("BALL", 1), to, box("30", "gold"))}
    ],
    hive: [
      {h: "Think like the crowd", p: "The answers are the most popular ones, not the cleverest ones. The more popular, the more points.", say: "Don't be clever. Say what most people would say.", v: row(stack(box("1 Towel · 34", "on"), box("2 Sunscreen · 25"), box("3 Umbrella · 12")))},
      {h: "Start with a face-off", p: own ? "The host reads a question out loud. Buzz in on your phone. The best answer wins the choice of who plays the board." : "One player from each team. The best answer wins the choice of who plays the board.", say: own ? "Listen carefully, because the question isn't on the TV yet. Everyone has a buzzer. First to hit it answers for their team, then the other team gets a go. Whoever has the higher answer decides which team plays." : "Send one player up from each team. First to call out answers first, and whoever has the higher answer decides which team plays.", v: row(box("Team Blue", "on"), `<span class="hv-or">vs</span>`, box("Team Coral", "on"))},
      {h: "Three strikes and they can steal", p: "Name answers one at a time. After three misses, the other team gets one guess to take all the points.", say: "Your team takes turns, no helping. Three misses and the other side can huddle and steal everything with one good answer.", v: row(box("Miss", "bad"), box("Miss", "bad"), box("Miss", "bad"), to, box("Steal", "gold"))}
    ],
    sub: [
      {h: "One leaking tank", p: "A category comes up. Whoever has the tank names something that fits, and it swims to the next diver.", say: own ? "There's one air tank and it's leaking. When it's yours, type anything in the category to get rid of it. You can type your answer early and send it when the tank reaches you." : "There's one air tank and it's leaking. When the phone's yours, type anything in the category, then pass the phone on.", v: row(box("An animal", "gold"), to, tel("It's yours", "Penguin"), to, box("Next diver", "on"))},
      {h: "Nobody knows when it runs out", p: "Hold it when it empties and you lose a breath. You have three. Last one breathing wins.", say: "I can't see the timer either. No repeats, and don't freeze. If it shakes, get rid of it fast.", v: row(box("Tick"), box("Tick"), box("Out of air", "bad"), to, lungs(2))},
      {h: "Make a deep cut", p: "Name something unusual and you choose who gets the tank.", say: "Dog just passes it along. Axolotl is a deep cut, and you get to throw the tank at anyone you like. Clever answers are weapons.", v: row(box("Dog"), box("Axolotl", "on"), to, box("Pick anyone", "gold"))},
      ...own ? [{h: "Out of air? Swim back", p: "When you're out, call who runs out next. Get it right and you're back in with one breath. You only get one comeback.", say: "Being out isn't the end. Before each tank, guess who's going to freeze. If you're right, you're back in the game.", v: row(box("I say Ben"), to, box("Ben runs out", "bad"), to, lungs(1))}] : []
    ],
    pc: [
      {h: "Draw a silly scene", p: "Everyone gets a different one on their phone. Draw it with your finger. No letters or numbers.", say: "You each get a scene, like a cat driving a bus. You've got a minute. It doesn't need to be good, and it's funnier if it isn't.", v: row(tel("Draw", "a cat driving a bus"))},
      {h: "Then it moves on", p: "The next person sees only your drawing and writes what they think it is. The next one draws that.", say: "Your drawing goes to somebody else, who has to describe it. Then somebody draws their description. It goes wrong very quickly.", v: row(doodle(crab), to, box("An angry sun", "on"), to, doodle("M50 28a22 22 0 1 0 .1 0M50 8v10M50 82v10M8 50h10M82 50h10M20 20l8 8M80 20l-8 8M40 46l8 4M60 46l-8 4M42 62q8-8 16 0"))},
      {h: "See what became of it", p: "The TV shows each story page by page. Then vote for the best one.", say: "We'll go through them one page at a time. Own up when it's yours.", v: row(box("Page 1"), box("Page 2"), box("Page 3"), to, box("Best story", "gold"))}
    ],
    ol: [
      {h: "Two truths and one lie", p: "Write two true things about yourself and one you made up.", say: "Pick truths that sound fake and a lie that sounds boring. Nobody sees which is which.", v: row(stack(box("I've met a prime minister"), box("I can't whistle"), box("I have a twin", "on")))},
      {h: "Spot the lie", p: "One person reads out all three. Ask them anything, then vote on your phone.", say: "When it's your turn, read all three out in the same voice. Everyone else, ask questions and watch their face.", v: row(tel("Which is the lie?", "I have a twin"))},
      {h: "Fool them or find them", p: "2 points for spotting a lie. 1 point for each person your own lie fools.", say: "So it pays to be a good liar and a good detective.", v: row(box("Spotted it · +2", "on"), box("Fooled 3 · +3", "gold"))}
    ],
    im: [
      {h: "Everyone gets a secret word", p: "It's on your phone. One of you is the impostor and only gets the category.", say: "Look at your phone and don't show anyone. Almost all of you have the same word. One of you has no idea what it is.", v: row(tel("The word is", "Pizza"), tel("The word is", "Pizza"), tel("You're the", "impostor"))},
      {h: "Give a one-word clue", p: "Take turns. Prove you know the word without giving it away.", say: "Too obvious and the impostor works it out. Too vague and everyone thinks it's you. You can't repeat a clue or say the word.", v: row(box("Cheesy", "on"), box("Round", "on"), box("Tasty?", "gold"))},
      {h: "Find the impostor", p: "Argue, then vote. 2 points for finding them. The impostor gets 1 for each person they fool.", say: "Ask people to explain their clue. If you're the impostor, act normal and blame somebody else.", v: row(box("Found them \u00b7 +2", "on"), box("Fooled 3 \u00b7 +3", "gold"))}
    ],
    bb: [
      {h: "Pick a category and an amount", p: "Bigger money means a harder clue. Whoever got the last one right picks next.", say: "There are six categories. If it's your turn, pick a category and how much on your phone. The more it's worth, the harder it is.", v: row(stack(box("Sea life", "on"), box("$200"), box("$400")), stack(box("Movies", "on"), box("$200", "gold"), box("$400")), stack(box("Myths", "on"), box("$200"), box("$400")))},
      {h: "First to buzz answers", p: "The button wakes up when the host has finished reading. Tap it, then say your answer out loud.", say: "Let me read the whole clue first. When your button lights up, hit it. If you're first, tell me your answer.", v: row(tel("It walks sideways", "BUZZ"), to, box("Crab", "on"))},
      {h: "Wrong answers cost you", p: "Right wins the money, wrong loses it, and then the others can buzz. One clue hides a wild card, where you bet on yourself.", say: "Don't buzz unless you know it, because a wrong answer takes the money away. If you find the wild card, you decide what it's worth.", v: row(box("Right · +$400", "on"), box("Wrong · -$400", "bad"), box("Wild card", "gold"))},
      {h: "Bet on the last question", p: "You see the category, choose your bet, then type your answer. You need money to play it.", say: "Everyone with money bets in secret, then types an answer. You can bet all of it, so anyone can still win.", v: row(tel("Your bet", "$1,000"), to, box("$2,000", "gold"))}
    ],
    bp: [
      {h: "Every answer is a number", p: "Nobody expects you to know it. Type your best guess on your phone.", say: "You won't know most of these, and that's the point. Just get as close as you can.", v: row(tel("Keys on a piano?", "90"))},
      {h: "Closest guesses score", p: "3 points for the closest, then 2, then 1. Get it exactly right for 2 extra.", say: "Too high or too low doesn't matter, only how close you are. Dead on gets you five points.", v: row(box("90 · +3", "on"), box("88", "gold"), box("80 · +2"), box("120 · +1"))}
    ],
    wb: [
      {h: "A strange word appears", p: "It's a real word that hardly anyone knows. Write a fake meaning on your phone that sounds true.", say: "The word is real. You're making up what it means. Make it sound like a dictionary, not a joke, or nobody will fall for it.", v: row(box("Nurdle", "gold"), to, tel("A small", "wooden boat"))},
      {h: "Find the real meaning", p: "All the fakes are mixed in with the real one. Vote for the one you believe.", say: "I'll read them all out. One is real and the rest are yours. Try to keep a straight face when I read your one.", v: row(stack(box("A small wooden boat"), box("A blob of toothpaste", "on"), box("A kind of fern")))},
      {h: "Score by being right, or sneaky", p: "2 points for finding the real one. 1 point for every person your fake fools.", say: "So there are two ways to win: know your words, or be a very good liar.", v: row(box("Found it · +2", "on"), box("Fooled 3 people · +3", "gold"))}
    ],
    ha: [
      {h: "Everyone gets the same prompt", p: "Type the funniest answer you can on your phone. Short usually wins.", say: "You all get the same silly prompt. There's no right answer, just make us laugh.", v: row(tel("Bad perfume name", "Eau No"))},
      {h: "Vote for the best one", p: "Nobody knows who wrote what. You can't vote for yourself.", say: "I'll read them all out, then you pick your favourite. No giving away which one is yours.", v: row(stack(box("Eau No", "on"), box("Wet Dog"), box("Uncle Steve")))},
      {h: "Votes are points", p: "1 point for every vote, and 2 more if yours is the favourite.", say: "Every vote is a point, and the favourite gets a bonus.", v: row(box("3 votes"), to, box("+5", "gold"))}
    ],
    sk: [
      {h: "Everyone draws the same thing", p: "Look at your phone, keep it secret, and draw it with your finger.", say: "Don't show anyone your phone and don't say what you're drawing. It doesn't have to be good. Bad drawings are better.", v: row(doodle(crab), doodle(crab), doodle(crab))},
      {h: "Except one of you", p: "One person got something slightly different. They don't know it's them. It could be you.", say: "Three people drew a crab and one drew a spider. That person thinks they're normal. If your drawing looks wrong, start worrying.", v: row(doodle(crab), doodle(crab), `<span class="hv-odd">${doodle(spider)}</span>`)},
      {h: "Spot the odd one", p: "2 points for finding them. The odd one gets 1 point for each player they fool.", say: "Each of you explains your drawing without naming it, then everyone votes. If you think it's you, vote for yourself.", v: row(box("Spotted · +2", "on"), box("Fooled 2 · +2", "gold"))}
    ],
    ww: [
      {h: "Who would do it?", p: "A question comes up. Pick the person here who fits it best.", say: "Something like \"Who would get lost in their own town?\" Pick a friend on your phone. You can pick yourself.", v: row(tel("Who would cry at an advert?", "Ben"))},
      {h: "Think like the room", p: "2 points if you picked the same person as the biggest group.", say: "You're not saying who you think it is. You're guessing who everyone else will say.", v: row(box("Ben · 4", "gold"), box("Ana · 1"), box("Cat · 1"))}
    ]
  };
})();
window.How = (() => {
  // `sync` is the hub's shared pointer: {g, i} while a slideshow is on, null when it isn't
  const dlg = document.createElement("dialog"); dlg.id = "howdlg"; dlg.setAttribute("aria-labelledby", "how-h"); document.body.append(dlg);
  let on = null, set = null;
  const slide = x => { const s = HOW[x.g][x.i]; return `<div class="how-v" aria-hidden="true">${s.v}</div><h2 id="how-h">${s.h}</h2><p>${s.p}</p>`; };
  const dots = x => `<div class="how-dots" aria-hidden="true">${HOW[x.g].map((_, i) => `<i class="${i === x.i ? "on" : ""}"></i>`).join("")}</div>`;
  const valid = x => x && HOW[x.g]?.[x.i] ? x : null;
  function host(x, tvOpen) {
    if (!x) { if (dlg.open) dlg.close(); return; }
    const n = HOW[x.g].length, last = x.i === n - 1; dlg.dataset.g = x.g;
    dlg.innerHTML = `<div class="how-top"><b>How to play ${esc(GAMES[x.g].name)}</b><span>${x.i + 1} of ${n} · ${tvOpen ? "showing on the TV" : "no TV window open, so turn this screen to the room"}</span></div><div class="how-slide">${slide(x)}</div><div class="how-say"><b>Say this</b><p>${HOW[x.g][x.i].say}</p></div><div class="how-nav"><button class="ghost-cta" data-hw="back" ${x.i ? "" : "disabled"}>Back</button><button class="big-cta" data-hw="next">${last ? "Done, let's play" : "Next"}</button></div><button class="how-x" data-hw="close">Close</button>`;
    if (!dlg.open) dlg.showModal(); dlg.querySelector('[data-hw="next"]').focus();
  }
  function tv(x) { let e = $("#howtv"); if (!x) return e?.remove(); if (!e) { e = document.createElement("div"); e.id = "howtv"; document.body.append(e); }
    const s = x.g + x.i; if (e.dataset.s === s) return; e.dataset.s = s; e.dataset.g = x.g; e.innerHTML = `<div class="how-slide">${slide(x).replace(' id="how-h"', "")}</div>${dots(x)}`; }
  const move = d => { const n = on.i + d; set(n < 0 ? on : HOW[on.g][n] ? {g: on.g, i: n} : null); };
  dlg.addEventListener("click", e => { const a = e.target.closest("button")?.dataset.hw; if (a === "back") move(-1); if (a === "next") move(1); if (a === "close") set(null); });
  dlg.addEventListener("cancel", e => { e.preventDefault(); set(null); });
  dlg.addEventListener("keydown", e => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); });
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-how]"); if (b && HOW[b.dataset.how]) set({g: b.dataset.how, i: 0}); });
  return {
    pages: g => HOW[g].map((_, i) => `<section class="how-slide">${slide({g, i}).replace(' id="how-h"', "")}</section>`).join(""), // every slide at once, for a phone
    init: f => { set = f; }, on: () => on,
    show(view, x, tvOpen) { on = valid(x); if (view === "host") host(on, tvOpen); else if (view === "screen") tv(on); },
    button: g => `<button class="howbtn" data-how="${g}">How to play</button>`
  };
})();
/* ================= Low Air: one leaking tank goes round the divers; name something in the category to get rid of it ================= */
const LS_SUB = "sub-state-v2", LS_PAST = "sub-used", PASS = 3000, MAX_DIVERS = 16;
// Rules, kept free of the page so they can be tested on their own.
const AirRules = {
  FLOOR: 6000, // whoever is handed the tank always gets at least this long
  norm: x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9 ]+/g, " ").trim().split(/\s+/).filter((w, i) => w && (i || !["the", "a", "an", "some"].includes(w))).join(" "),
  one: x => x.length > 3 ? x.replace(/ies$/, "y").replace(/s$/, "") : x, // dogs counts as dog
  dist(p, q) { const d = Array.from({length: p.length + 1}, (_, i) => [i, ...Array(q.length).fill(0)]); for (let j = 1; j <= q.length; j++) d[0][j] = j;
    for (let i = 1; i <= p.length; i++) for (let j = 1; j <= q.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (p[i - 1] === q[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && p[i - 1] === q[j - 2] && p[i - 2] === q[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
    return d[p.length][q.length]; },
  // Which answer in the category did they mean? {i, deep} or {no: "empty" | "list" | "used"}. Exact first, then plurals and spacing, then a typo or two, then "brown bear" for bear.
  find(text, cat, used) {
    const R = AirRules, t = R.norm(text); if (!t) return {no: "empty"};
    const names = cat.a.flatMap((x, i) => x.split("=").map(w => [R.norm(w), i])), flat = x => R.one(x).replace(/ /g, "");
    let hit = names.find(([w]) => w === t) || names.find(([w]) => flat(w) === flat(t));
    if (!hit) { let best = 9; for (const n of names) { const len = Math.min(n[0].length, t.length), room = len >= 8 ? 2 : len >= 5 ? 1 : 0; if (!room || Math.abs(n[0].length - t.length) > room) continue; const d = R.dist(t, n[0]); if (d <= room && d < best) { best = d; hit = n; } } }
    if (!hit && t.includes(" ")) { const last = R.one(t.split(" ").at(-1)); if (last.length > 2) hit = names.find(([w]) => R.one(w) === last); }
    return !hit ? {no: "list"} : used.includes(hit[1]) ? {no: "used", i: hit[1]} : {i: hit[1], deep: hit[1] >= cat.c};
  },
  fuse: (level, speed, rnd) => Math.max(12000, Math.min(45000, Math.round((20000 + 20000 * rnd) * Math.pow(.93, level) * speed))),
  hand(t, left, own) { const passUntil = own ? 0 : t + PASS; return {passUntil, endsAt: (passUntil || t) + Math.max(left, AirRules.FLOOR)}; },
  next(ps, id) { const i = ps.findIndex(p => p.id === id); for (let n = 1; n <= ps.length; n++) { const p = ps[(i + n) % ps.length]; if (p.air > 0 && p.id !== id) return p.id; } return id; },
  over: ps => { const alive = ps.filter(p => p.air > 0); return alive.length > 1 ? null : alive[0]?.id || ps[0]?.id || null; },
  backIn: (calls, gone, ps) => Object.keys(calls).filter(id => calls[id] === gone && ps.some(p => p.id === id && p.air <= 0 && !p.back))
};
const SUITS = ["#E9A23B", "#D9574A", "#6FA8DC", "#7DBE72", "#B48CF0", "#F08DB4", "#E8D45C", "#5FC4B8"];
// A diver in an old brass helmet; the face follows what is happening to them.
const diverSVG = (n, mood) => { const c = SUITS[n % SUITS.length], eyes = {calm: `<circle cx="51" cy="49" r="3.4"/><circle cx="69" cy="49" r="3.4"/>`, panic: `<circle cx="50" cy="48" r="6" fill="#fff" stroke="#131313" stroke-width="2.5"/><circle cx="70" cy="48" r="6" fill="#fff" stroke="#131313" stroke-width="2.5"/><circle cx="50" cy="48" r="2"/><circle cx="70" cy="48" r="2"/>`, out: `<path d="M46 45l8 8M54 45l-8 8M66 45l8 8M74 45l-8 8" stroke="#131313" stroke-width="3" stroke-linecap="round"/>`}[mood], mouth = {calm: `<path d="M53 59q7 5 14 0" fill="none" stroke="#131313" stroke-width="3" stroke-linecap="round"/>`, panic: `<ellipse cx="60" cy="61" rx="5" ry="4"/>`, out: `<path d="M53 62h14" stroke="#131313" stroke-width="3" stroke-linecap="round"/>`}[mood];
  return `<svg viewBox="0 0 120 158" aria-hidden="true"><g stroke="#131313" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M44 132l-14 20h24l6-18M76 132l14 20H66l-6-18" fill="#3B3934"/><path d="M34 92q26-12 52 0l6 42q-32 10-64 0z" fill="${c}"/><path d="M36 98q-16 10-16 28M84 98q16 10 16 28" fill="none" stroke-width="13"/><path d="M36 98q-16 10-16 28M84 98q16 10 16 28" fill="none" stroke="${c}" stroke-width="6"/><path d="M40 86h40l5 12H35z" fill="#C98F2E"/><circle cx="60" cy="50" r="36" fill="#E8B44C"/><path d="M52 14v-7h16v7" fill="#C98F2E"/><circle cx="60" cy="52" r="23" fill="#DDF4F6"/><path d="M28 34l6 4M92 34l-6 4M28 68l6-3M92 68l-6-3"/></g><g fill="#131313">${eyes}${mouth}</g><path d="M46 38q6-7 14-7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`; };
const lungsHTML = (n, max) => `<span class="lungs" role="img" aria-label="${n} breaths left">${Array.from({length: Math.max(n, max)}, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
/* The answer pad, on a player's own phone or the shared one. It is patched, never redrawn, so the keyboard stays up and you can type ahead. */
const AirPad = {
  draw(root, c, name, act) {
    let el = root.querySelector("#air");
    if (!el) { root.innerHTML = `<div class="booth" id="air"><div class="bhead"><b class="airme"></b><span class="airlungs"></span></div><p class="note" id="pconn" role="status"></p><div class="airhead"><div class="airq"></div><div class="airpic"></div></div><div class="airstate" role="status"><h2></h2><p></p></div><div class="airaim vlist"></div><form class="typeans" id="airform"><input class="fld ansin" id="airin" maxlength="40" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" aria-label="Your answer" placeholder="Type your answer"><button class="big-cta">Send</button></form><p class="airlog note"></p></div>`; el = root.querySelector("#air");
      el.querySelector("#airform").addEventListener("submit", e => { e.preventDefault(); const i = el.querySelector("#airin"), v = i.value.trim(); i.focus(); if (!v || el.dataset.st !== "hold") return; i.value = ""; el.querySelector(".airstate p").textContent = `Checking "${v}"`; AirPad.act({text: v, n: now()}); });
      el.addEventListener("click", e => { const b = e.target.closest("[data-to]"); if (b) AirPad.act({to: +b.dataset.to}); }); }
    AirPad.act = act; const st = c.aim ? "aim" : c.st, was = el.dataset.st, $$ = q => el.querySelector(q), txt = (q, v) => { if ($$(q).textContent !== v) $$(q).textContent = v; };
    el.dataset.st = st; txt(".airme", name); txt(".airq", c.q); $$(".airlungs").innerHTML = lungsHTML(+c.air || 0, +c.max || 3);
    const why = {list: `"${c.no?.text}" isn't on the list`, used: `"${c.no?.text}" has been said`, empty: "Type something first"}[c.no?.why];
    const [h, p] = {hold: ["It's yours", why || "Name one, fast"], aim: ["Deep cut", "Nobody else thought of that. Who gets the tank?"], wait: [`${c.who} has it`, "Have your next answer ready"], ready: [c.mine ? "You start" : `${c.who} starts`, "Get an answer ready"], paused: ["Paused", "The host has paused the game"], boom: [c.mine ? "You ran out" : `${c.who} ran out`, c.mine ? "You lose a breath" : "Next tank coming"]}[st] || ["Look at the TV", ""];
    txt(".airstate h2", h); txt(".airstate p", p); $$(".airstate").classList.toggle("bad", !!c.no && st === "hold");
    const mood = st === "hold" || st === "aim" ? "panic" : st === "boom" && c.mine ? "out" : "calm", pic = $$(".airpic"); if (pic.dataset.m !== c.me + mood) { pic.dataset.m = c.me + mood; pic.innerHTML = diverSVG(+c.me || 0, mood); }
    $$(".airaim").innerHTML = st === "aim" ? c.aim.map(([i, n]) => `<button class="vbtn" data-to="${+i}">${esc(n)}</button>`).join("") : ""; $$("#airform").hidden = st === "aim"; $$("#airform button").disabled = st !== "hold";
    txt(".airlog", c.log?.length ? "Said: " + c.log.join(", ") : "");
    if (st === "hold" && was !== "hold") { navigator.vibrate?.(120); $$("#airin").focus(); }
  }
};
window.SUB = (() => {
  const app = $("#app-sub"), R = AirRules, LEVELS = [["Relaxed", 1.35], ["Normal", 1], ["Frantic", .7]];
  let curView = "", db = null, ref = null, connected = false, BANK = [], S, bc = null, sceneKey = "", seen = {};
  const blank = () => ({id: uid().slice(0, 5), name: "", air: 3, back: false, said: 0});
  const fresh = k => ({rev: k?.rev || 0, phase: "lobby", ps: k?.ps || [], set: k?.set || {air: 3, speed: 1}, round: 0, cat: {title: ""}, ci: -1, past: k?.past || [], holder: null, endsAt: 0, at: 0, passUntil: 0, hold: false, rest: 0, own: !!window.Phones, aim: false, tries: 0, no: null, used: [], log: [], calls: {}, gone: null, saved: [], missed: [], last: null, win: null, k: ""});
  const sane = s => s && typeof s === "object" && Array.isArray(s.ps) && s.phase ? {...fresh(), ...(s = window.scrub(s)), set: {...fresh().set, ...(s.set || {})}, ps: s.ps.filter(p => p?.id && typeof p.name === "string").map(p => ({...blank(), ...p, air: +p.air || 0})), ...(["ready", "play", "blown"].includes(s.phase) && !s.ps.some(p => p.id === s.holder) ? {phase: "lobby"} : {})} : null;
  S = sane(lsGet(LS_SUB)) || fresh();
  try { bc = new BroadcastChannel("party-sub"); } catch {}
  const P = id => S.ps.find(p => p.id === id), nm = id => P(id)?.name || "", live = () => ["ready", "play", "blown"].includes(S.phase), passing = () => S.phase === "play" && now() < S.passUntil, alive = () => S.ps.filter(p => p.air > 0), nice = w => w.replace(/^./, c => c.toUpperCase());
  let writing = false, dirty = false;
  async function commit() {
    S.rev++; lsSet(LS_SUB, S); try { bc?.postMessage(S); } catch {} window.Phones?.flush?.(); render();
    if (!ref) return; dirty = true; if (writing) return; writing = true;
    while (dirty) { dirty = false; try { await ref.set(JSON.parse(JSON.stringify(S))); } catch (e) { console.warn(e); } } writing = false;
  }
  /* ---------- the round ---------- */
  function start() {
    const named = S.ps.filter(p => p.name.trim()); if (named.length < 2) return toast("Low Air needs at least two divers."); if (!BANK.length) return toast("Still loading. Try again in a second.");
    S.ps = named.map(p => ({...p, name: p.name.trim(), air: S.set.air, back: false, said: 0})); S.round = 0; S.win = null; S.gone = null; S.gid = uid(); S.own = !!window.Phones; tank(S.ps[Math.floor(Math.random() * S.ps.length)].id);
  }
  const recall = () => { const h = Played.get(LS_PAST); if (h.length || lsGet(LS_PAST)) S.past = h; };
  function tank(first) { // a new tank and a new category
    recall();
    let open = BANK.map((_, i) => i).filter(i => !S.past.includes(BANK[i].q)); if (!open.length) { S.past = S.past.slice(-Math.floor(BANK.length / 2)); toast("You've played every category, so they're starting again.", 6000); open = BANK.map((_, i) => i).filter(i => !S.past.includes(BANK[i].q)); }
    const ci = open[Math.floor(Math.random() * open.length)]; S.past.push(BANK[ci].q); Played.set(LS_PAST, S.past);
    Object.assign(S, {phase: "ready", round: S.round + 1, ci, cat: {title: BANK[ci].q}, holder: first, at: now() + 4200, endsAt: 0, passUntil: 0, hold: false, aim: false, tries: 0, no: null, used: [], log: [], calls: {}, saved: [], missed: [], last: null, k: uid()}); commit();
  }
  function open() { const f = R.fuse(S.round - 1, S.set.speed, Math.random()); S.passUntil = S.own ? 0 : now() + PASS; S.endsAt = (S.passUntil || now()) + f; S.at = now(); S.phase = "play"; S.k = uid(); commit(); }
  function passTo(id) { Object.assign(S, R.hand(now(), S.endsAt - now(), S.own), {holder: id, aim: false, tries: 0, no: null, k: uid()}); commit(); }
  function accept(i, text, deep) {
    const id = S.holder; if (i >= 0) S.used.push(i); P(id).said++; S.log.push({text, id, deep}); S.last = {id, text, ok: true, deep, at: now()}; S.no = null;
    if (deep && alive().length > 2) { S.aim = true; S.tries++; return commit(); } passTo(R.next(S.ps, id));
  }
  function say(raw) {
    const text = String(raw || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40), cat = BANK[S.ci]; if (!cat || S.aim) return;
    const f = R.find(text, cat, S.used), again = S.log.some(l => R.norm(l.text) === R.norm(text));
    if (f.no || again) { S.no = {text, why: again ? "used" : f.no}; S.tries++; S.last = {id: S.holder, text, ok: false, at: now()}; return commit(); }
    accept(f.i, nice(cat.a[f.i].split("=")[0]), f.deep);
  }
  function blow() {
    const id = S.holder, p = P(id); p.air = Math.max(0, p.air - 1); p.outAt = S.round; S.gone = id; S.saved = R.backIn(S.calls, id, S.ps); for (const x of S.saved) Object.assign(P(x), {air: 1, back: true});
    const cat = BANK[S.ci]; S.missed = (cat?.a || []).map((a, i) => [a, i]).filter(([, i]) => i < cat.c && !S.used.includes(i)).slice(0, 4).map(([a]) => ({text: nice(a.split("=")[0])}));
    Object.assign(S, {phase: "blown", at: now() + 5200, endsAt: 0, passUntil: 0, aim: false, k: uid()}); commit();
  }
  function onward() { S.hold = false; const w = R.over(S.ps); if (w) { S.phase = "over"; S.win = w; S.at = 0; return commit(); } tank(P(S.gone)?.air > 0 ? S.gone : R.next(S.ps, S.gone)); }
  const pause = () => { if (!live() || S.hold) return; S.rest = Math.max(1500, (S.phase === "play" ? S.endsAt - Math.max(now(), S.passUntil) : S.at - now())); S.hold = true; commit(); };
  const resume = () => { if (!live() || !S.hold) return; S.hold = false; if (S.phase === "play") { S.passUntil = S.own ? 0 : now() + PASS; S.endsAt = (S.passUntil || now()) + Math.max(S.rest, R.FLOOR); S.k = uid(); } else S.at = now() + S.rest; commit(); };
  function drop(id) { // the host removes a diver, mid-game or not
    if (S.phase === "over") S.gid = null; // that game is already counted; don't score it again without them
    const had = S.holder === id, to = had ? R.next(S.ps, id) : null; S.ps = S.ps.filter(p => p.id !== id); S.tries++; if (S.gone === id) S.gone = S.ps[0]?.id || null;
    if (live()) { const w = S.ps.length < 2 || R.over(S.ps); if (w) { if (!S.ps.length) S = fresh(S); else { S.phase = "over"; S.win = R.over(S.ps); } } else if (had) return S.phase === "play" ? passTo(to) : (S.holder = to, commit()); } commit();
  }
  /* ---------- answers from phones ---------- */
  const heard = new Set();
  function input(id, m) {
    if (curView !== "host" || S.hold || !P(id)) return;
    if (m.k === `call${S.round}.${S.ps.length}`) { const t = S.ps[m.pick]; if (canCall(id) && Number.isInteger(m.pick) && t?.air > 0) { S.calls[id] = t.id; commit(); } return; }
    if (S.phase !== "play" || S.holder !== id || passing()) return;
    // a quick second answer can leave the phone before it hears the first was turned down: same turn is enough, each one counted once
    if (m.text && Number.isFinite(m.n)) { if (String(m.k).split(".")[0] !== S.k || heard.has(id + m.n)) return; heard.add(id + m.n); } else if (m.k !== `${S.k}.${S.tries}`) return;
    if (S.aim) { const t = S.ps[m.to]; if (Number.isInteger(m.to) && t?.air > 0 && t.id !== id) passTo(t.id); } else if (m.text) say(m.text);
  }
  const calling = () => S.phase === "ready" || (S.phase === "play" && now() < S.at + 6000), canCall = id => P(id)?.air <= 0 && !P(id).back && calling() && !S.calls[id];
  function card(id) {
    const p = P(id), me = S.ps.filter(x => x.name.trim()).indexOf(p), w = (h, t) => ({t: "wait", h, p: t, diver: me, mood: S.phase !== "lobby" && p.air <= 0 ? "out" : "calm"});
    if (S.phase === "lobby") return w("You're in", "Low Air starts soon. Keep this page open.");
    if (S.phase === "over") return w(S.win === id ? "Last one breathing" : `${nm(S.win)} wins`, `You named ${p.said}.`);
    if (S.hold && p.air <= 0) return w("Paused", "The host has paused the game.");
    if (p.air <= 0) { if (S.calls[id]) return w(`You called ${nm(S.calls[id])}`, "If they run out next, you swim back in."); if (canCall(id)) return {t: "choose", k: `call${S.round}.${S.ps.length}`, h: "Who runs out next? Get it right and you're back in", opts: S.ps.map((x, i) => [String(i), x.name]).filter((_, i) => S.ps[i].air > 0)}; return w("Out of air", p.back ? "That was your one way back. Cheer someone on." : "You can call who's next when the next tank starts."); }
    return pad(id);
  }
  const pad = id => ({t: "air", me: S.ps.findIndex(x => x.id === id), k: `${S.k}.${S.tries}`, q: S.cat.title, st: S.hold ? "paused" : S.phase === "blown" ? "boom" : S.phase === "ready" ? "ready" : S.holder === id ? "hold" : "wait", mine: (S.phase === "blown" ? S.gone : S.holder) === id, who: nm(S.phase === "blown" ? S.gone : S.holder), air: P(id)?.air, max: S.set.air, no: S.holder === id ? S.no : null, aim: S.aim && S.holder === id && S.phase === "play" ? S.ps.map((x, i) => [i, x.name]).filter(([i]) => S.ps[i].air > 0 && S.ps[i].id !== id) : null, log: S.log.slice(-5).map(l => l.text)});
  /* the shared phone: everyone's answers go through one pad, handed along with the tank */
  let shown = null;
  async function relay(m) { m = {...m, id: S.holder, at: now()}; lsSet("party-pass", m); try { bc?.postMessage({pass: m}); } catch {} if (db) try { await db.doc("pass/sub").set(m); } catch (e) { toast("That didn't send. Try again."); } }
  function fromShared(m) { if (curView !== "host" || S.own || !m) return; if (m.seen) { if (S.phase === "play" && m.k === S.k && S.seen !== S.k && !S.hold) { const late = now() - (S.passUntil - PASS); S.seen = S.k; S.passUntil += late; S.endsAt += late; commit(); } return; } input(m.id, m); }
  function phone() {
    const h = S.holder, name = nm(h); if (S.phase === "play" && shown !== S.k) { shown = S.k; relay({k: S.k, seen: 1}); }
    const card2 = (a, b, n) => { app.innerHTML = `<div class="booth"><div class="bhead"><b>Low Air</b></div><div class="panel passing">${b ? `<p class="note">${b}</p>` : ""}<h2>${esc(a)}</h2>${n ? `<b class="passn">${n}</b>` : ""}</div></div>`; };
    if (S.phase === "lobby") return card2("Ready", "Keep this page open"); if (S.phase === "over") return card2(`${nm(S.win)} wins`, "Last one breathing"); if (S.hold) return card2("Paused", "The host has paused the game");
    if (S.phase === "ready") return card2(name, "Give the phone to"); if (S.phase === "blown") return card2(`${nm(S.gone)} ran out`, "Hold on for the next tank"); if (passing()) return card2(name, "Pass the phone to", Math.ceil((S.passUntil - now()) / 1000));
    AirPad.draw(app, pad(h), name, v => relay({...v, k: `${S.k}.${S.tries}`}));
  }
  /* ---------- host screen ---------- */
  function guide() {
    const n = esc(nm(S.holder)), t = S.phase === "lobby" ? (S.own ? "Players join by scanning the code on the TV, or type names yourself. Then click <b>Start the dive</b>." : "Type each player's name. Open this link on your phone, tap <b>Pass-around phone</b> and lock it to that page, then click <b>Start the dive</b>.")
      : S.phase === "over" ? "That's the game. Go again, or click <b>All games</b>." : S.hold ? "Paused. Click <b>Carry on</b> when everyone's ready." : S.phase === "ready" ? `Read out the category: <b>${esc(S.cat.title)}</b>. ${n} starts.` : S.phase === "blown" ? `${esc(nm(S.gone))} ran out of air. The next tank starts by itself.` : S.aim ? `Deep cut. ${n} picks who gets the tank.` : `<b>${n}</b> has the tank. It runs by itself, so you can play too.`;
    return `<div class="nowbar" role="status"><span>Do this now</span><p>${t}</p>${S.phase === "lobby" ? How.button("sub") : ""}</div>`;
  }
  const bar = () => `<div class="hbar"><div class="rd">Low Air<small>${S.phase === "lobby" ? "Setup" : S.phase === "over" ? "Game over" : `Tank ${S.round}`}</small></div><span class="sp"></span><button class="tbtn" data-go="home">All games</button><a class="tbtn" href="${Hub.url}#screen" target="_blank" rel="noopener" style="text-decoration:none">Open TV window ↗</a><button class="tbtn danger" data-s="startOver" title="Clears the game and goes back to setup. Names stay.">Start over</button></div>`;
  const typeFor = () => S.phase === "play" && S.own && !S.hold && !window.Phones?.has("sub", S.holder) ? (S.aim ? `<p class="note">${esc(nm(S.holder))} has no phone. Ask who gets the tank.</p><div class="choice">${S.ps.map((p, i) => p.air > 0 && p.id !== S.holder ? `<button data-s="to" data-id="${i}">${esc(p.name)}</button>` : "").join("")}</div>` : `<form class="typeans" id="airhost"><label class="note" for="airhostin">${esc(nm(S.holder))} has no phone. Type what they say.</label><input class="fld" id="airhostin" maxlength="40" autocomplete="off"><button class="ghost-cta">Send it</button></form>`) : "";
  function host() {
    let m, side; const names = ids => ids.map(i => esc(nm(i))).join(", ");
    if (S.phase === "lobby") {
      while (S.ps.length < 6) S.ps.push(blank()); const n = S.ps.filter(p => p.name.trim()).length;
      m = `<h3>Divers <small id="subn">${n} ready</small></h3>${S.ps.map((p, i) => `<div class="prow subrow"><span class="idx">${i + 1}</span><input class="fld" id="dn-${esc(p.id)}" data-diver="${esc(p.id)}" value="${esc(p.name)}" maxlength="14" placeholder="Player name" aria-label="Player ${i + 1}" autocomplete="off"></div>`).join("")}<button class="ghost-cta" data-s="addRow" ${S.ps.length >= MAX_DIVERS ? "disabled" : ""}>Add a row</button><button class="big-cta" data-s="start" ${n > 1 && BANK.length ? "" : "disabled"}>${n > 1 ? "Start the dive" : "Add at least 2 players"}</button>`;
      side = `<h3>Settings</h3><div class="setg"><label>Breaths each<select class="fld" data-airset="air">${[1, 2, 3, 4, 5].map(x => `<option ${S.set.air === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label>Speed<select class="fld" data-airset="speed">${LEVELS.map(([l, v]) => `<option value="${v}" ${S.set.speed === v ? "selected" : ""}>${l}</option>`).join("")}</select></label></div><p class="note">Best with 3 to 8 people. ${BANK.length} categories, ${BANK.filter(k => !S.past.includes(k.q)).length} you haven't played. None comes round again until you've seen them all.</p>`;
    } else {
      const no = S.no && S.phase === "play";
      m = S.phase === "over" ? `<h3>${esc(nm(S.win))} wins</h3><button class="big-cta" data-s="start">Dive again, same divers</button><button class="ghost-cta" data-s="lobby">Change players</button>`
        : `<div class="qcard"><p class="q">${esc(S.cat.title)}</p><p class="a"><span>${S.phase === "blown" ? "Ran out of air" : "Has the tank"}</span><b>${esc(nm(S.phase === "blown" ? S.gone : S.holder))}</b></p></div>${S.phase === "blown" && S.saved.length ? `<p class="note">${names(S.saved)} called it and swam back in.</p>` : ""}${typeFor()}
        ${no ? `<div class="airno"><p>"${esc(S.no.text)}" ${S.no.why === "used" ? "has been said already" : "isn't on the list"}.</p>${S.no.why === "list" ? `<button class="pick" data-s="allow">Allow it</button>` : ""}</div>` : ""}
        <div class="choice subctl"><button data-s="${S.hold ? "resume" : "pause"}">${S.hold ? "Carry on" : "Pause"}</button><button data-s="skip">New category</button></div><p class="note airlog">${S.log.length ? "Said so far: " + S.log.map(l => esc(l.text)).join(", ") : "Nothing said yet"}</p>`;
      side = `<h3>Divers</h3><table class="ptable"><thead><tr><th>Diver</th><th>Breaths</th><th class="n">Named</th><th></th></tr></thead><tbody>${S.ps.map(p => `<tr class="${S.holder === p.id && live() ? "cur" : ""}"><td>${esc(p.name)}</td><td><span class="airadj"><button class="icobtn" data-s="less" data-id="${esc(p.id)}" aria-label="Take a breath from ${esc(p.name)}">−</button><b class="num">${p.air}</b><button class="icobtn" data-s="more" data-id="${esc(p.id)}" aria-label="Give ${esc(p.name)} a breath">+</button></span></td><td class="n">${p.said}</td><td class="n"><button class="pick" data-s="remove" data-id="${esc(p.id)}">Remove</button></td></tr>`).join("")}</tbody></table>`;
    }
    app.innerHTML = `<div class="host">${bar()}${guide()}<div class="hgrid"><div class="panel">${m}</div><div class="panel">${side}</div></div></div>`;
  }
  /* ---------- the TV: one underwater scene that is patched, so the tank really moves ---------- */
  const spot = (i, n) => { const rows = n > 6 ? 2 : 1, per = Math.ceil(n / rows), r = Math.floor(i / per), c = i % per, inRow = r === rows - 1 ? n - per * r : per, x = (c + .5) / inRow; return {x: 5 + x * 90, y: rows === 1 ? 64 - Math.sin(x * Math.PI) * 5 : 45 + r * 29 - Math.sin(x * Math.PI) * 3, w: Math.min(rows === 1 ? (n < 5 ? 25 : 20) : 10.5, 92 / per), nw: Math.min(20, 84 / per)}; };
  const SEA = `<svg class="seabg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 60q100-34 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0V0H0z" fill="#EAE8E3"/><path d="M0 60q100-34 200 0t200 0 200 0 200 0 200 0 200 0 200 0 200 0" fill="none" stroke="#131313" stroke-width="5"/><path d="M0 760q220-110 470-40t520 0 610-20v200H0z" fill="#131313" opacity=".1"/><path d="M0 830q300-80 640-24t960-26v120H0z" fill="#D9BE86"/><path d="M0 830q300-80 640-24t960-26" fill="none" stroke="#131313" stroke-width="5"/><g fill="none" stroke="#131313" stroke-width="16" stroke-linecap="round"><path d="M90 850q-34-60 0-110t0-110M140 850q30-46 0-90t4-76M1490 830q-34-66 0-120t0-120M1440 840q30-46 0-90"/></g><g fill="none" stroke="#3E8E62" stroke-width="8" stroke-linecap="round"><path d="M90 850q-34-60 0-110t0-110M140 850q30-46 0-90t4-76M1490 830q-34-66 0-120t0-120M1440 840q30-46 0-90"/></g><path d="M1180 850a46 34 0 0 1 92 0z" fill="#B9B6AE" stroke="#131313" stroke-width="5"/><path d="M330 846a30 22 0 0 1 60 0z" fill="#B9B6AE" stroke="#131313" stroke-width="5"/></svg>`;
  const TANK = `<svg viewBox="0 0 80 130" aria-hidden="true"><g stroke="#131313" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M32 20V8h16v12M24 8h32" fill="#C9C6BE"/><path d="M12 48q0-28 28-28t28 28v64q0 12-12 12H24q-12 0-12-12z" fill="#EFCB57"/><path d="M12 78h56" stroke-width="16"/><path d="M12 78h56" stroke="#F6F5F2" stroke-width="9"/><path d="M50 36l-8 12 9 6-7 11" fill="none"/></g></svg>`;
  function scene() { // rebuilt only when the divers or the screen change
    const list = S.ps.filter(p => p.name.trim()), n = list.length, big = {lobby: `<h2 class="airtitle">Low Air</h2><p>${S.own ? "Name something in the category before the tank runs out" : "One phone, one leaking tank. Get rid of it before it runs out"}</p>`, over: `<h2 class="airtitle">${esc(nm(S.win))}</h2><p>Last one breathing, with ${P(S.win)?.said || 0} named</p>`}[S.phase];
    app.innerHTML = `<div class="scr airtv"><div class="sea">${SEA}<div class="airtop">${big || `<p class="airround"></p><h2 class="aircat"></h2><ol class="airsaid"></ol>`}</div>${list.map((p, i) => { const s = spot(i, n); return `<div class="dv" data-id="${esc(p.id)}" style="--nw:${s.nw.toFixed(1)};--x:${s.x.toFixed(1)};--y:${s.y.toFixed(1)};--w:${s.w.toFixed(1)}"><div class="dvsay" aria-live="polite"></div><div class="dvpic"></div><b>${esc(p.name)}</b><span class="dvair"></span></div>`; }).join("")}${big ? "" : `<div class="tank">${TANK}<i></i><i></i><i></i></div>`}<div class="airflash"></div></div>${AU.on ? "" : `<button class="sound-nag">Click anywhere to turn on sound</button>`}</div>`;
  }
  function tv() {
    const key = [S.phase === "lobby" || S.phase === "over" ? S.phase + S.win : "dive", AU.on, ...S.ps.filter(p => p.name.trim()).map(p => p.id + p.name)].join();
    if (key !== sceneKey || !app.querySelector(".airtv")) { sceneKey = key; scene(); if (S.phase === "over") { FX.confetti(); if (AU.on) SFX.fanfare(); } else FX.stopConfetti(); }
    const sea = app.querySelector(".sea"); sea.style.setProperty("--deep", Math.min(45, S.round * 5) + "%");
    S.ps.filter(p => p.name.trim()).forEach((p, i) => {
      const e = sea.querySelector(`.dv[data-id="${CSS.escape(p.id)}"]`); if (!e) return; const mine = live() && S.holder === p.id && S.phase !== "blown", hit = S.phase === "blown" && S.gone === p.id, out = S.phase !== "lobby" && p.air <= 0 && !hit, mood = hit || out ? "out" : mine ? "panic" : "calm";
      e.classList.toggle("on", mine); e.classList.toggle("hit", hit); e.classList.toggle("gone", out); e.classList.toggle("back", S.phase === "blown" && S.saved.includes(p.id));
      if (e.dataset.mood !== mood) { e.dataset.mood = mood; e.querySelector(".dvpic").innerHTML = diverSVG(i, mood); } const a = lungsHTML(p.air, S.set.air); if (e.dataset.air !== String(p.air)) { e.dataset.air = p.air; e.querySelector(".dvair").innerHTML = S.phase === "lobby" ? "" : a; }
      const L = S.last, talk = S.phase === "play" && L?.id === p.id && now() - L.at < 2200 ? L : null, say = e.querySelector(".dvsay"); say.textContent = talk ? talk.text : hit ? "Out of air" : S.phase === "blown" && S.saved.includes(p.id) ? "Back in" : ""; say.className = "dvsay" + (say.textContent ? " show" : "") + (talk && !talk.ok ? " no" : talk?.deep ? " deep" : "");
    });
    if (!live()) return; const h = S.ps.findIndex(p => p.id === S.holder), s = spot(h, S.ps.length), t = sea.querySelector(".tank"); if (!t) return;
    t.style.setProperty("--tx", s.x.toFixed(1)); t.style.setProperty("--ty", (s.y + (S.ps.length > 6 ? 2 : -2)).toFixed(1)); t.style.setProperty("--off", (s.w * .5).toFixed(1)); t.classList.toggle("burst", S.phase === "blown");
    const put = (q, v) => { const e = sea.querySelector(q); if (e && e.textContent !== v) e.textContent = v; };
    put(".airround", S.hold ? "Paused" : S.phase === "ready" ? `Tank ${S.round}. ${nm(S.holder)} starts` : S.phase === "blown" ? (S.missed.length ? "Nobody said" : `Tank ${S.round}`) : S.aim ? `Deep cut. ${nm(S.holder)} picks who gets it` : passing() ? `Pass the phone to ${nm(S.holder)}` : `Tank ${S.round}`); put(".aircat", S.cat.title);
    const said = S.phase === "blown" ? S.missed.map(m => `<li class="miss">${esc(m.text)}</li>`).join("") : S.log.slice(-7).map(l => `<li class="${l.deep ? "deep" : ""}">${esc(l.text)}</li>`).join(""), ol = sea.querySelector(".airsaid"); if (ol.innerHTML !== said) ol.innerHTML = said;
    sound();
  }
  function sound() { const once = (k, f) => { if (seen[k]) return; seen[k] = 1; if (AU.on) f(); }; if (S.phase === "ready") once("r" + S.k, SFX.sting); if (S.phase === "blown") once("b" + S.k, () => { SFX.buzzer(); SFX.thump(); }); if (S.phase === "play" && S.last) once("l" + S.last.at, () => S.last.ok ? (S.last.deep ? SFX.bank() : SFX.whoosh()) : SFX.strike()); }
  function render() {
    if (curView === "host") { const f = document.activeElement, id = f?.id, v = f?.value, at = f?.selectionStart, k = S.k; host(); const e = id && document.getElementById(id); if (e && (id.startsWith("dn-") || id === "airhostin")) { if (id === "airhostin" && render.k === k) e.value = v; e.focus(); try { e.setSelectionRange(at, at); } catch {} } else if (S.phase === "play") $("#airhostin")?.focus(); render.k = k; }
    else if (curView === "booth") phone(); else if (curView === "screen") tv();
  }
  /* ---------- clicks ---------- */
  app.addEventListener("submit", e => { if (e.target.id !== "airhost") return; e.preventDefault(); const v = $("#airhostin").value; $("#airhostin").value = ""; if (curView === "host" && S.phase === "play") say(v); });
  app.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled || curView !== "host") return; if (b.dataset.go) return Hub.go(b.dataset.go);
    const a = b.dataset.s, id = b.dataset.id; if (!a) return;
    if (["remove", "startOver"].includes(a) && !b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Tap again"; return; }
    if (a === "start") return start(); if (a === "pause") return pause(); if (a === "resume") return resume(); if (a === "remove") return drop(id);
    if (a === "startOver" || a === "lobby") { S = {...fresh(S), ps: S.ps.map(p => ({...p, air: 3, back: false, said: 0}))}; return commit(); }
    if (a === "addRow") { S.ps.push(blank()); return commit(); }
    if (a === "skip" && S.phase === "blown") return onward();
    if (a === "skip" && live()) { S.round--; return tank(P(S.holder)?.air > 0 ? S.holder : R.next(S.ps, S.holder)); }
    if (a === "allow" && S.no) return accept(-1, nice(S.no.text), false);
    if (a === "to") { const t = S.ps[+id]; if (S.aim && t?.air > 0) passTo(t.id); return; }
    if (a === "more" || a === "less") { const p = P(id), was = p?.air; if (!p) return; p.air = Math.max(0, Math.min(5, p.air + (a === "more" ? 1 : -1))); if (was && !p.air) p.outAt = S.round; if (a === "less" && live() && R.over(S.ps)) return onward(); if (S.holder === id && !p.air) { if (S.phase === "play") return passTo(R.next(S.ps, id)); if (S.phase === "ready") S.holder = R.next(S.ps, id); } return commit(); }
  });
  let typeT;
  app.addEventListener("input", e => { const p = e.target.dataset.diver && P(e.target.dataset.diver); if (!p || curView !== "host") return; p.name = e.target.value.slice(0, 14); const n = S.ps.filter(x => x.name.trim()).length, b = $('#app-sub [data-s=start]'); $("#subn").textContent = n + " ready"; b.disabled = n < 2 || !BANK.length; b.textContent = n > 1 ? "Start the dive" : "Add at least 2 players"; clearTimeout(typeT); typeT = setTimeout(commit, 400); });
  app.addEventListener("keydown", e => { if (e.key !== "Enter" || !e.target.dataset?.diver) return; const all = [...document.querySelectorAll("[data-diver]")]; (all[all.indexOf(e.target) + 1] || e.target).focus(); });
  app.addEventListener("change", e => { const k = e.target.dataset.airset; if (k && curView === "host") { S.set[k] = +e.target.value; commit(); } });
  /* ---------- the clock: only the host decides when the tank runs out ---------- */
  let beat = 0, wasPassing = false;
  setInterval(() => {
    if (!curView || S.hold) return;
    if (curView === "host") {
      if (S.phase === "ready" && now() >= S.at) return open(); if (S.phase === "blown" && now() >= S.at) return onward();
      if (S.phase === "play" && now() > S.endsAt + 4000) { S.rest = 9000; S.hold = true; return commit(); } // the laptop was asleep: don't punish whoever was holding it
      if (S.phase === "play" && now() > S.endsAt + 350) return blow();
    }
    if (curView === "booth" && (passing() || wasPassing)) { wasPassing = passing(); phone(); }
    if (curView === "screen" && live()) { tv(); const left = S.endsAt - now(), near = S.phase === "play" && !passing() && left < 3500; app.querySelector(".tank")?.classList.toggle("near", near); if (S.phase === "play" && !passing() && now() - beat > (near ? 260 : 1000)) { beat = now(); if (AU.on) near ? SFX.beep(3) : SFX.tick(9); } }
  }, 100);
  async function connect(v) {
    db = await Hub.db(); if (!db) return;
    if (v === "host") db.doc("pass/sub").onSnapshot(s => { if (!s.metadata?.fromCache) fromShared(s.data()); }, e => console.warn(e));
    let first = true; const doc = db.doc("games/sub");
    doc.onSnapshot(snap => { const raw = snap.data(), d = raw && sane(JSON.parse(JSON.stringify(raw)));
      if (v === "host") { if (first && snap.metadata?.fromCache) return; ref = doc; if (first) { first = false; if (d && d.rev >= S.rev) { S = d; pause(); render(); } else if (S.rev) commit(); } else if (d && d.rev > S.rev && !snap.metadata?.hasPendingWrites) { S = d; render(); } }
      else if (d) { S = d; render(); } }, e => console.warn(e));
  }
  if (bc) bc.onmessage = e => { if (e.data?.pass) return fromShared(e.data.pass); const d = sane(e.data); if (curView !== "host" && d && d.rev >= S.rev) { S = d; render(); } };
  addEventListener("storage", e => { if (e.key === "party-pass") fromShared(lsGet("party-pass")); if (e.key === LS_SUB && curView && curView !== "host") { const d = sane(lsGet(LS_SUB)); if (d && d.rev >= S.rev) { S = d; render(); } } });
  return {
    show(v) { curView = v; sceneKey = ""; if (v === "host") { recall(); if (live() && !S.hold) pause(); if (!BANK.length) fetch("air.json").then(r => r.json()).then(r => { BANK = r; render(); }).catch(() => toast("Couldn't load the categories.")); } render(); if (!connected) { connected = true; connect(v); } },
    hide() { if (curView === "host") pause(); curView = ""; app.innerHTML = ""; FX.stopConfetti(true); },
    result: () => S.phase === "over" && S.gid ? {k: S.gid, rows: S.ps.map(p => ({n: p.name, s: p.id === S.win ? 1e6 : p.outAt || 0, w: {wordy: p.said}}))} : null, // whoever lasted longest
    cheer: () => S.phase !== "lobby", seats: () => S.ps.filter(p => p.name.trim()).map(p => ({id: p.id, name: p.name})), lobby: () => S.phase === "lobby", card, input,
    addSeat: name => { let p = S.ps.find(x => !x.name.trim() && document.activeElement?.id !== "dn-" + x.id); if (!p) { if (S.ps.length >= MAX_DIVERS) return null; S.ps.push(p = blank()); } p.name = name; commit(); return p.id; },
    played: () => Played.get(LS_PAST).length, forget() { S.past = []; Played.set(LS_PAST, []); commit(); },
    render, clock: () => null, timedOut: () => false, resume: () => live(), get S() { return S; }
  };
})();
const cash = n => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US");
/* ================= shared parts of the phone round games (Ballpark, Word Bluff): players, saving, timers, the host and TV frames ================= */
function roundGame({slot, title, data, fresh, phases, onTick, oneRound, turn}) {
  const app = $("#app-" + slot), LS = slot + "-state-v1"; let view = "", bc = null, lastPhase = null, bank = [], used = new Set();
  const recall = () => { used = new Set(Played.get(slot + "-used").filter(x => typeof x === "string")); }; recall();
 
  try { bc = new BroadcastChannel("party-" + slot); } catch {}
  const base = k => ({rev: k?.rev || 0, phase: "lobby", players: (k?.players || []).map(p => ({...p, score: 0})), rounds: k?.rounds || 8, sec: k?.sec || 30, round: 0, k: "", endsAt: 0, ...fresh(k)});
  const sane = s => s && typeof s === "object" && Array.isArray(s.players) && s.phase ? {...base(), ...(s = window.scrub(s)), players: s.players.filter(p => p?.id && typeof p.name === "string").map(p => ({...p, score: +p.score || 0}))} : null;
  const G = {S: sane(lsGet(LS)) || base(), app, get view() { return view; }, P: id => G.S.players.find(p => p.id === id), nm: id => G.P(id)?.name || "?", left: () => Math.max(0, G.S.endsAt - now())};
  G.commit = quiet => { G.S.rev++; lsSet(LS, G.S); try { bc?.postMessage(G.S); } catch {} window.Phones?.flush?.(); if (!quiet) G.render(); };
  if (bc) bc.onmessage = e => { const d = sane(e.data); if (view !== "host" && d && d.rev >= G.S.rev) { G.S = d; G.render(); } };
  addEventListener("storage", e => { if (e.key === LS && view !== "host") { const d = sane(lsGet(LS)); if (d) { G.S = d; G.render(); } } });
  const keyOf = x => hash(normKey(JSON.stringify(x))); // remembered by what it says, so adding questions later never shuffles the memory
  G.draw = (ok = () => true) => { recall(); const all = bank.filter(ok); let av = all.filter(x => !used.has(keyOf(x))); if (!av.length) { const mine = new Set(all.map(keyOf)); [...used].filter(k => mine.has(k)).slice(0, -Math.floor(all.length / 2) || undefined).forEach(k => used.delete(k)); av = all.filter(x => !used.has(keyOf(x))); /* the latest half stays out, so nothing repeats within a game */ toast("You've played every one of these, so they're starting again.", 6000); } const x = av[Math.floor(Math.random() * av.length)]; used.add(keyOf(x)); Played.set(slot + "-used", [...used]); return x; };
  G.timer = sec => { G.S.endsAt = now() + sec * 1000; G.S.k = uid(); };
  G.newGame = () => { G.S.players.forEach(p => { p.score = 0; p.w = {}; }); G.S.round = 1; G.S.gid = uid(); };
  G.credit = (id, what) => { const p = G.P(id); if (p) (p.w ||= {})[what] = (p.w[what] || 0) + 1; }; // for the awards at the end of the night
  G.startOver = () => { G.S = {...base(G.S), rev: G.S.rev}; G.commit(); };
  G.arm = (b, text) => { if (b.dataset.armed) return true; b.dataset.armed = 1; b.textContent = text; setTimeout(() => { if (b.isConnected) G.render(); }, 2500); return false; };
  G.board = (pts) => `<table class="ptable"><thead><tr><th>Player</th><th class="n">This round</th><th class="n">Total</th></tr></thead><tbody>${[...G.S.players].sort((a, b) => b.score - a.score).map(p => `<tr><td>${esc(p.name)}</td><td class="n">${pts && pts[p.id] != null ? "+" + pts[p.id] : ""}</td><td class="n">${p.score}</td></tr>`).join("")}</tbody></table>`;
  G.frame = (guide, main, side) => `<div class="host"><div class="hbar"><div class="rd">${title}<small>${G.S.phase === "lobby" ? "Setup" : G.S.phase === "over" ? "Final scores" : oneRound && G.S.rounds < 2 ? "Playing" : `Round ${G.S.round} of ${G.S.rounds}`}</small></div><span class="sp"></span><button class="tbtn" data-go="home">All games</button><a class="tbtn" href="${Hub.url}#screen" target="_blank" rel="noopener" style="text-decoration:none">Open TV window ↗</a><button class="tbtn danger" data-rg="startOver" title="Clears scores and goes back to setup. Players stay.">Start over</button></div><div class="nowbar" role="status"><span>Do this now</span><p>${guide}</p>${G.S.phase === "lobby" ? How.button(slot) : ""}</div><div class="hgrid"><div class="panel">${main}</div><div class="panel">${side}</div></div></div>`;
  G.players = () => G.S.players.length ? `<div class="histlist" style="max-height:none">${G.S.players.map(p => `<div><span>${esc(p.name)}</span><span>${window.Phones?.has(slot, p.id) ? "phone connected" : "no phone"} <button class="pick" data-rg="remove" data-id="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">Remove</button></span></div>`).join("")}</div>` : `<p class="note">Nobody yet. Players go to the player link and type the code on the TV.</p>`;
  G.settings = () => `<div class="setg">${oneRound ? "" : `<label>Rounds<select class="fld" data-rgset="rounds">${[5, 8, 10, 15].map(n => `<option ${G.S.rounds === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>`}<label>Seconds to ${slot === "sk" || slot === "pc" ? "draw" : "answer"}<select class="fld" data-rgset="sec">${[20, 30, 45, 60, 90].map(n => `<option ${G.S.sec === n ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>`;
  // turn(S) says who has to answer right now: m holds what's in, ids is who it's asked of, fix: false means it can't be taken back
  const asked = () => { const t = turn?.(G.S); return t && {...t, ids: (t.ids || G.S.players.map(p => p.id)).filter(G.P)}; }, missing = t => t.ids.filter(id => t.m[id] == null);
  G.dots = ids => { const t = asked(), all = t ? t.ids : G.S.players.map(p => p.id), out = t ? missing(t) : []; return `<div class="votesin">${all.map(id => `<i class="${ids.includes(id) ? "on" : ""}" title="${esc(G.nm(id))}"></i>`).join("")}<span>${ids.length && out.length && out.length < 3 ? `Waiting for ${out.map(id => esc(G.nm(id))).join(" and ")}` : `${ids.length} of ${all.length} in`}</span></div>`; };
  G.tvFrame = (body, top = "") => { const ch = G.S.phase !== lastPhase; lastPhase = G.S.phase; if (ch && G.S.phase === "over") FX.confetti(); else if (ch) FX.stopConfetti();
    return `<div class="scr"><div class="substage ${ch ? "enter" : ""}">${top}${body}</div>${AU.on ? "" : `<button class="sound-nag">Click anywhere to turn on sound</button>`}</div>`; };
  G.clockTV = () => G.S.endsAt ? `<span class="ledwin lclock" id="rgclock"><b class="led num" id="rgtime">${mmss(G.left())}</b></span>` : "";
  G.render = () => { const f = document.activeElement, id = view === "host" && app.contains(f) && f.dataset.fix, typed = f?.value; G.drawing = true; // a phone can redraw the page while the host is typing a score
    try { if (view === "host") app.innerHTML = phases.host(); else if (view === "screen") app.innerHTML = phases.tv(); } catch (e) { console.error(e); }
    G.drawing = false; const el = id && app.querySelector(`[data-fix="${id}"]`); if (el) { el.value = typed; el.focus(); } };
  app.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled || view !== "host") return;
    if (b.dataset.go) return Hub.go(b.dataset.go);
    const a = b.dataset.rg; if (!a) return;
    if (a === "startOver") { if (G.arm(b, "Tap again to start over")) G.startOver(); return; }
    if (a === "remove") { if (G.arm(b, "Tap again")) { G.S.players = G.S.players.filter(p => p.id !== b.dataset.id); G.commit(); } return; }
    phases.act?.(a, b);
  });
  app.addEventListener("change", e => { const t = e.target; if (view !== "host" || !t.dataset.rgset) return; G.S[t.dataset.rgset] = +t.value; G.commit(); });
  setInterval(() => { if (!view) return; const el = $("#rgtime"); if (el) el.textContent = mmss(G.left()); $("#rgclock")?.classList.toggle("low", G.S.endsAt && G.left() <= 5000); if (view === "host") onTick?.(); }, 200);
  G.api = {
    show(v) { view = v; lastPhase = null; if (v === "host" && data && !bank.length) fetch(data).then(r => r.json()).then(r => { bank = r; G.render(); }).catch(() => toast("Couldn't load the questions.")); G.render(); },
    hide() { view = ""; app.innerHTML = ""; FX.stopConfetti(true); },
    render: () => G.render(), get S() { return G.S; },
    seats: () => G.S.players.map(p => ({id: p.id, name: p.name})), lobby: () => G.S.phase === "lobby",
    played: () => { recall(); return data ? used.size : null; }, forget() { used.clear(); Played.set(slot + "-used", []); },
    undo(id, k) { const t = asked(); if (view !== "host" || !t || t.fix === false || k !== G.S.k || t.m[id] == null) return; delete t.m[id]; G.commit(); }, // a player changes their mind before time's up
    result: () => G.S.phase === "over" && G.S.gid ? {k: G.S.gid, rows: G.S.players.map(p => ({n: p.name, s: p.score, w: p.w}))} : null,
    cheer: () => G.S.phase !== "lobby",
    extra(id) { // the same on every phone: how you're doing, and who the room is waiting for
      const S = G.S, me = G.P(id), t = asked(), x = {}; if (!me || S.phase === "lobby") return x;
      if (S.players.some(p => p.score)) Object.assign(x, {pts: me.score, place: 1 + S.players.filter(p => p.score > me.score).length, tied: S.players.some(p => p !== me && p.score === me.score), of: S.players.length, over: S.phase === "over"});
      if (t) { const out = missing(t).filter(i => i !== id); if (out.length && out.length < 4) x.wait = out.map(G.nm); if (t.fix !== false && t.m[id] != null) x.edit = 1; } return x; },
    canJoin: true, // a late arrival joins from the next question
    addSeat: name => { if (G.S.players.length >= 24) return null; const p = {id: uid(), name, score: 0}; G.S.players.push(p); G.commit(); return p.id; },
    clock: () => G.S.endsAt && G.left() > 0 ? {key: slot + G.S.k, left: G.left()} : null, timedOut: () => false, resume: () => !["lobby", "over"].includes(G.S.phase)
  };
  G.ready = () => !data || bank.length > 0;
  return G;
}
/* ================= Ballpark: a question with a number for an answer; everyone guesses on their phone, closest wins ================= */
const BallparkRules = {
  // 3, 2 and 1 points for the three closest (a tie shares the place); spot on earns 2 more. For big numbers, within half a percent is spot on.
  score(answer, guesses) {
    const ids = Object.keys(guesses), dist = id => Math.abs(guesses[id] - answer), places = [...new Set(ids.map(dist))].sort((a, b) => a - b), out = {};
    for (const id of ids) { const place = places.indexOf(dist(id)), spot = dist(id) === 0 || (Math.abs(answer) >= 10000 && dist(id) <= Math.abs(answer) * .005); out[id] = Math.max(0, 3 - place) + (spot ? 2 : 0); }
    return out;
  },
  parse(v) { const n = Number(String(v ?? "").replace(/[\s,$]/g, "")); return String(v ?? "").trim() && Number.isFinite(n) && Math.abs(n) < 1e12 ? n : null; }
};
window.BP = (() => {
  const R = BallparkRules, fmtN = n => G.S.q?.u === "year" ? String(Math.round(n)) : Number(n).toLocaleString(undefined, {maximumFractionDigits: 3}); // years read 1492, not 1,492
  const G = roundGame({slot: "bp", title: "Ballpark", data: "bp.json", fresh: () => ({q: null, ans: {}, res: null}), turn: S => S.phase === "ask" && {m: S.ans}, onTick: () => { const S = G.S; if (S.phase === "ask" && now() > S.endsAt + 800) reveal(); },
    phases: {host, tv, act(a) { if (a === "start") start(); if (a === "reveal") reveal(); if (a === "next") next(); }}});
  function ask() { const S = G.S, r = G.draw(); S.q = {q: r[0], a: +r[1], u: r[2] || ""}; S.ans = {}; S.res = null; S.phase = "ask"; G.timer(S.sec); G.commit(); }
  function start() { if (!G.S.players.length) return toast("Players join from their phones first."); if (!G.ready()) return toast("Questions are still loading."); G.newGame(); ask(); }
  function reveal() { const S = G.S; if (S.phase !== "ask") return; S.res = R.score(S.q.a, S.ans); const best = Math.max(...Object.values(S.res)); for (const id in S.res) if (S.res[id] === best) G.credit(id, "guess"); for (const p of S.players) p.score += S.res[p.id] || 0; S.phase = "reveal"; S.endsAt = 0; G.commit(); }
  function next() { const S = G.S; if (S.round >= S.rounds) { S.phase = "over"; S.endsAt = 0; return G.commit(); } S.round++; ask(); }
  function host() {
    const S = G.S, top = () => [...S.players].sort((a, b) => b.score - a.score)[0];
    if (S.phase === "lobby") return G.frame(S.players.length ? "When everyone's in, click <b>Start Ballpark</b>." : "Players go to the player link on their phones and type the code on the TV.", `<h3>Ballpark</h3><p class="note">A question with a number for an answer. Everyone types a guess on their phone. The closest three score 3, 2 and 1, and spot on scores 2 more.</p>${G.settings()}<button class="big-cta" data-rg="start" ${S.players.length ? "" : "disabled"}>${S.players.length ? "Start Ballpark" : "Waiting for players"}</button>`, `<h3>Players <small>${S.players.length} joined</small></h3>${G.players()}`);
    if (S.phase === "ask") return G.frame("Read the question out loud. It reveals by itself when everyone's in or the clock runs out.", `<div class="qcard"><p class="q">${esc(S.q.q)}</p><p class="a"><span>Answer</span><b>${fmtN(S.q.a)} ${esc(S.q.u)}</b></p></div>${G.dots(Object.keys(S.ans))}<button class="big-cta" data-rg="reveal">Reveal now</button>`, G.board());
    if (S.phase === "reveal") return G.frame("Read out the answer and who was closest, then go on.", `<h3>${fmtN(S.q.a)} ${esc(S.q.u)}</h3><table class="ptable"><thead><tr><th>Player</th><th class="n">Guess</th><th class="n">Off by</th></tr></thead><tbody>${Object.entries(S.ans).sort((a, b) => Math.abs(a[1] - S.q.a) - Math.abs(b[1] - S.q.a)).map(([id, g]) => `<tr><td>${esc(G.nm(id))}</td><td class="n">${fmtN(g)}</td><td class="n">${fmtN(Math.abs(g - S.q.a))}</td></tr>`).join("")}</tbody></table><button class="big-cta" data-rg="next">${S.round >= S.rounds ? "See the final scores" : "Next question"}</button>`, G.board(S.res));
    return G.frame(`<b>${esc(top()?.name || "")}</b> wins. Play again, or pick another game.`, `<h3>${esc(top()?.name || "")} wins</h3><button class="big-cta" data-rg="start">Play again</button>`, G.board());
  }
  function tv() {
    const S = G.S, head = t => `<div class="subtop"><div class="kicker">${t}</div>${G.clockTV()}<div class="kicker">${S.phase === "ask" ? G.dots(Object.keys(S.ans)) : ""}</div></div>`;
    if (S.phase === "lobby") return G.tvFrame(`<div class="hero"><div class="kicker">Closest guess wins</div><div class="huge">Ball<span class="lit-cyan">park</span></div><div class="sub">${S.players.length ? `<b>${S.players.length}</b> joined: ${S.players.map(p => esc(p.name)).join(", ")}` : "Join on your phone"}</div></div>`);
    if (S.phase === "ask") return G.tvFrame(`<div class="subq">${esc(S.q.q)}</div><div class="sub center">Type your guess on your phone${S.q.u ? ` (${esc(S.q.u)})` : ""}</div>`, head(`Question ${S.round} of ${S.rounds}`));
    if (S.phase === "reveal") { const g = Object.entries(S.ans), vals = g.map(x => x[1]).concat(S.q.a), lo = Math.min(...vals), hi = Math.max(...vals), at = v => hi === lo ? 50 : 6 + (v - lo) / (hi - lo) * 88;
      return G.tvFrame(`<div class="subq">${esc(S.q.q)}</div><div class="bpline"><i class="bpans" style="left:${at(S.q.a)}%"><b>${fmtN(S.q.a)}</b></i>${g.sort((a, b) => a[1] - b[1]).map(([id, v], i) => `<i class="bpg ${S.res[id] ? "pts" : ""}" style="left:${at(v)}%;--row:${i % 3}"><b>${esc(G.nm(id))}</b><span>${fmtN(v)}${S.res[id] ? ` · +${S.res[id]}` : ""}</span></i>`).join("")}</div>`, head(`Question ${S.round} of ${S.rounds}`)); }
    const top = [...S.players].sort((a, b) => b.score - a.score);
    return G.tvFrame(`<div class="hero"><div class="kicker">Ballpark champion</div><div class="huge lit-gold">${esc(top[0]?.name || "")}</div><div class="sub">${top.map(p => `${esc(p.name)} ${p.score}`).join(" · ")}</div></div>`);
  }
  return {...G.api,
    card(id) { const S = G.S, w = (h, p) => ({t: "wait", h, p});
      if (S.phase === "lobby") return w("You're in", "Ballpark starts soon.");
      if (S.phase === "ask") return {t: "num", k: S.k, q: S.q.q, unit: S.q.u, done: S.ans[id] != null, left: G.left()};
      if (S.phase === "reveal") return w(`Answer: ${fmtN(S.q.a)} ${S.q.u}`, S.ans[id] == null ? "You didn't guess." : `You said ${fmtN(S.ans[id])}. ${S.res[id] ? `+${S.res[id]} points.` : "No points this time."}`);
      return w("Game over", "Look at the TV."); },
    input(id, m) { const S = G.S; if (G.view !== "host" || S.phase !== "ask" || m.k !== S.k || S.ans[id] != null || !G.P(id)) return; const n = R.parse(m.text); if (n == null) return; S.ans[id] = n; if (S.players.every(p => S.ans[p.id] != null)) return reveal(); G.commit(); }
  };
})();
/* ================= Word Bluff: a rare real word; everyone writes a fake meaning, then everyone hunts for the real one ================= */
const BluffRules = {
  norm: s => String(s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(),
  knew: (real, fakes) => Object.keys(fakes).filter(id => BluffRules.norm(fakes[id]) === BluffRules.norm(real)),
  // The real meaning plus each different fake, shuffled. Identical fakes merge (both authors score); a "fake" that is the real meaning is left out.
  options(real, fakes, rnd) {
    const out = [{text: real, by: null}], R = BluffRules.norm(real);
    for (const [id, text] of Object.entries(fakes)) { const n = BluffRules.norm(text); if (!n || n === R) continue; const same = out.find(o => o.by && BluffRules.norm(o.text) === n); if (same) same.by.push(id); else out.push({text, by: [id]}); }
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  },
  // 2 for picking the real one, 1 to each author for every friend their fake fooled, 2 for writing the real meaning without being told.
  score(opts, votes, knew) {
    const pts = {}, add = (id, n) => pts[id] = (pts[id] || 0) + n; knew.forEach(id => add(id, 2));
    for (const [voter, i] of Object.entries(votes)) { const o = opts[i]; if (!o || o.by?.includes(voter)) continue; if (!o.by) add(voter, 2); else o.by.forEach(a => add(a, 1)); }
    return pts;
  }
};
window.WB = (() => {
  const R = BluffRules, VOTE_SEC = 30;
  const G = roundGame({slot: "wb", title: "Word Bluff", data: "words.json", fresh: k => ({sec: k?.sec || 60, word: null, fakes: {}, opts: [], votes: {}, knew: [], res: null}), turn: S => S.phase === "write" ? {m: S.fakes} : S.phase === "vote" && {m: S.votes, ids: voters().map(p => p.id)}, onTick: () => { const S = G.S; if ((S.phase === "write" || S.phase === "vote") && now() > S.endsAt + 800) advance(); },
    phases: {host, tv, act(a) { if (a === "start") start(); if (a === "advance") advance(); if (a === "next") next(); }}});
  const writers = () => G.S.players.filter(p => G.S.fakes[p.id] != null).map(p => p.id), voters = () => G.S.players.filter(p => !G.S.knew.includes(p.id));
  function write() { const S = G.S, r = G.draw(); Object.assign(S, {word: {title: r[0], text: r[1], say: r[2] || ""}, fakes: {}, opts: [], votes: {}, knew: [], res: null, phase: "write"}); G.timer(S.sec); G.commit(); }
  function start() { if (G.S.players.length < 2) return toast("Word Bluff needs at least two players."); if (!G.ready()) return toast("Words are still loading."); G.newGame(); write(); }
  function advance() { const S = G.S;
    if (S.phase === "write") { S.knew = R.knew(S.word.text, S.fakes); S.opts = R.options(S.word.text, S.fakes, Math.random); S.phase = "vote"; G.timer(VOTE_SEC); return G.commit(); }
    if (S.phase === "vote") { S.res = R.score(S.opts, S.votes, S.knew); for (const [v, i] of Object.entries(S.votes)) { const by = S.opts[i]?.by; if (by === null) G.credit(v, "eye"); else if (by && !by.includes(v)) by.forEach(a => G.credit(a, "liar")); } for (const p of S.players) p.score += S.res[p.id] || 0; S.phase = "reveal"; S.endsAt = 0; G.commit(); } }
  function next() { const S = G.S; if (S.round >= S.rounds) { S.phase = "over"; S.endsAt = 0; return G.commit(); } S.round++; write(); }
  const optText = o => o.by ? o.by.map(G.nm).join(" and ") : "The real meaning";
  const sayIt = () => G.S.word.say ? `<p class="sayit"><span>Say it</span> ${esc(G.S.word.say)}</p>` : ""; // only ever on the host's screen
  function host() {
    const S = G.S, top = [...S.players].sort((a, b) => b.score - a.score)[0];
    if (S.phase === "lobby") return G.frame(S.players.length > 1 ? "When everyone's in, click <b>Start Word Bluff</b>." : "Players go to the player link on their phones and type the code on the TV.", `<h3>Word Bluff</h3><p class="note">The TV shows a rare real word. Everyone writes a believable fake meaning on their phone. Then everyone votes for the one they think is real. 2 points for finding it, 1 for every friend your fake fools.</p>${G.settings()}<button class="big-cta" data-rg="start" ${S.players.length > 1 ? "" : "disabled"}>${S.players.length > 1 ? "Start Word Bluff" : "Needs two players"}</button>`, `<h3>Players <small>${S.players.length} joined</small></h3>${G.players()}`);
    if (S.phase === "write") return G.frame("Read the word out loud. Everyone writes a fake meaning on their phone.", `<div class="qcard"><p class="q">${esc(S.word.title)}</p>${sayIt()}<p class="a"><span>Real meaning</span><b>${esc(S.word.text)}</b></p></div>${G.dots(writers())}<button class="big-cta" data-rg="advance">Move on to voting</button>`, G.board());
    if (S.phase === "vote") return G.frame("Read every meaning out loud. Everyone votes on their phone for the real one.", `<h3>${esc(S.word.title)}</h3>${sayIt()}<ol class="wbopts">${S.opts.map(o => `<li>${esc(o.text)} <small>${esc(optText(o))}</small></li>`).join("")}</ol>${G.dots(Object.keys(S.votes))}<button class="big-cta" data-rg="advance">Show the answer</button>`, G.board());
    if (S.phase === "reveal") return G.frame("Read out who fooled whom, then go on.", `<h3>${esc(S.word.title)}: ${esc(S.word.text)}</h3>${sayIt()}${S.knew.length ? `<p class="note">${S.knew.map(G.nm).map(esc).join(", ")} knew it already (+2).</p>` : ""}<button class="big-cta" data-rg="next">${S.round >= S.rounds ? "See the final scores" : "Next word"}</button>`, G.board(S.res));
    return G.frame(`<b>${esc(top?.name || "")}</b> wins. Play again, or pick another game.`, `<h3>${esc(top?.name || "")} wins</h3><button class="big-cta" data-rg="start">Play again</button>`, G.board());
  }
  function tv() {
    const S = G.S, head = (t, ids) => `<div class="subtop"><div class="kicker">${t}</div>${G.clockTV()}<div class="kicker">${ids ? G.dots(ids) : ""}</div></div>`;
    if (S.phase === "lobby") return G.tvFrame(`<div class="hero"><div class="kicker">Fake it till they believe it</div><div class="huge">Word <span class="lit-cyan">Bluff</span></div><div class="sub">${S.players.length ? `<b>${S.players.length}</b> joined: ${S.players.map(p => esc(p.name)).join(", ")}` : "Join on your phone"}</div></div>`);
    if (S.phase === "write") return G.tvFrame(`<div class="hero"><div class="huge">${esc(S.word.title)}</div><div class="sub">What does it mean? Write a fake meaning on your phone that sounds real.</div></div>`, head(`Word ${S.round} of ${S.rounds}`, writers()));
    if (S.phase === "vote") return G.tvFrame(`<div class="wbword">${esc(S.word.title)}</div><ol class="wbtv ${crowd(S.opts.length)}">${S.opts.map(o => `<li>${esc(o.text)}</li>`).join("")}</ol><div class="sub center">Vote on your phone for the real meaning</div>`, head(`Word ${S.round} of ${S.rounds}`, Object.keys(S.votes)));
    if (S.phase === "reveal") return G.tvFrame(`<div class="wbword">${esc(S.word.title)}</div><ol class="wbtv rev ${crowd(S.opts.length)}">${S.opts.map((o, i) => { const who = Object.entries(S.votes).filter(([, v]) => v === i).map(([id]) => G.nm(id)); return `<li class="${o.by ? "" : "real"}">${esc(o.text)}<small>${o.by ? `Fake by ${esc(optText(o))}` : "The real meaning"}${who.length ? ` · picked by ${who.map(esc).join(", ")}` : ""}</small></li>`; }).join("")}</ol>`, head(`Word ${S.round} of ${S.rounds}`));
    const top = [...S.players].sort((a, b) => b.score - a.score);
    return G.tvFrame(`<div class="hero"><div class="kicker">Best bluffer</div><div class="huge lit-gold">${esc(top[0]?.name || "")}</div><div class="sub">${top.map(p => `${esc(p.name)} ${p.score}`).join(" · ")}</div></div>`);
  }
  return {...G.api,
    card(id) { const S = G.S, w = (h, p) => ({t: "wait", h, p});
      if (S.phase === "lobby") return w("You're in", "Word Bluff starts soon.");
      if (S.phase === "write") return {t: "text", k: S.k, h: `Make up a meaning for "${S.word.title}"`, p: "Make it sound real. Short is good.", max: 80, done: S.fakes[id] != null, left: G.left()};
      if (S.phase === "vote") { if (S.knew.includes(id)) return w("You knew it", "That's the real meaning. +2 points. Sit back while the others vote.");
        return {t: "choose", k: S.k, h: `Which is the real meaning of "${S.word.title}"?`, opts: S.opts.map((o, i) => [String(i), o.text]).filter((_, i) => !S.opts[i].by?.includes(id)), done: S.votes[id] != null, left: G.left()}; }
      if (S.phase === "reveal") { const fooled = Object.entries(S.votes).filter(([v, i]) => v !== id && S.opts[i]?.by?.includes(id)).map(([v]) => G.nm(v)); return w(S.word.text, `${fooled.length ? `You fooled ${fooled.length > 3 ? fooled.length + " people" : fooled.join(" and ")}. ` : ""}${S.res[id] ? `+${S.res[id]} points this round.` : "No points this round."}`); }
      return w("Game over", "Look at the TV."); },
    input(id, m) { const S = G.S; if (G.view !== "host" || m.k !== S.k || !G.P(id)) return;
      if (S.phase === "write" && S.fakes[id] == null) { const t = String(m.text ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80); if (!t) return; S.fakes[id] = t; if (S.players.every(p => S.fakes[p.id] != null)) return advance(); return G.commit(); }
      if (S.phase === "vote" && S.votes[id] == null && !S.knew.includes(id)) { const i = Number(m.pick); if (!Number.isInteger(i) || !S.opts[i] || S.opts[i].by?.includes(id)) return; S.votes[id] = i; if (voters().every(p => S.votes[p.id] != null)) return advance(); G.commit(); } }
  };
})();
/* ================= Big Board: six categories, five amounts, buzz in on your phone, and one last question to bet on ================= */
const BoardRules = {
  value: (row, round) => (row + 1) * 200 * round,
  most: (score, round) => Math.max(score, 1000 * round), // the biggest wild card bet: all you have, or the top amount on the board
  bet(v, lo, hi) { const n = BallparkRules.parse(v); return n == null ? null : Math.max(lo, Math.min(hi, Math.floor(n))); },
  finalists: players => players.filter(p => p.score > 0).sort((a, b) => a.score - b.score).map(p => p.id), // lowest first, so the leader is shown last
  wild(n, rnd) { const cols = [0, 1, 2, 3, 4, 5], out = []; while (out.length < n) out.push([cols.splice(Math.floor(rnd() * cols.length), 1)[0], 1 + Math.floor(rnd() * 4)]); return out; } // never under the cheapest clue
};
window.BB = (() => {
  const R = BoardRules, BUZZ = 10, ANSWER = 10, BET = 30, LAST = 60, SHOW = 6 /* how long an answer stays up before the board comes back by itself */, WAKE = 400 /* ms, the same as .bbgo */, OTHER = 9; // OTHER is "Pick a different category"
  let clicked = 0, fixing = false;
  const G = roundGame({slot: "bb", title: "Big Board", data: "board.json", oneRound: true,
    fresh: k => ({rounds: k?.rounds === 2 ? 2 : 1, cats: [], done: [], wild: [], pick: null, sel: null, open: null, opensAt: 0, who: null, out: [], bet: 0, right: false, last: null, bets: {}, ans: {}, order: [], show: 0, marks: {}, back: null, fx: null, nextAt: 0}),
    turn: S => S.phase === "bets" ? {m: S.bets, ids: S.order} : S.phase === "last" && {m: S.ans, ids: S.order},
    onTick() { const S = G.S; if (S.nextAt && now() >= S.nextAt) { S.nextAt = 0; return next(); } if (!S.endsAt || now() < S.endsAt + 1200) return; if (S.phase === "buzz") nobody(true); else if (S.phase === "answer") judge(false, true); else if (S.phase === "wager") setBet(worth()); else if (S.phase === "bets") askLast(); else if (S.phase === "last") showLast(); },
    phases: {host, tv, act(a, b) { const d = b.dataset; if (a === "fix") { fixing = !fixing; return G.render(); } if (a !== "toLast") { if (now() - clicked < 450) return; clicked = now(); } /* the buttons share one spot, so a double click would skip a step */ ({start, open: () => open(+d.c, +d.r), buzzers, right: () => judge(true), wrong: () => judge(false), nobody: () => nobody(), next, back, askLast, showLast, mark: () => mark(d.ok === "1"), nextLast, skipBet: () => setBet(worth()),
      toLast: () => { if (loaded() && G.arm(b, "Tap again to finish the board")) endBoard(); }}[a] || (() => {}))(); }}});
  const clue = (S = G.S) => S.open && S.cats[S.open.c].q[S.open.r], worth = (S = G.S) => S.bet || R.value(S.open.r, S.round), gone = (c, r) => G.S.done.includes(`${c}-${r}`), isWild = (c, r) => G.S.wild.some(w => w[0] === c && w[1] === r);
  const fx = k => { G.S.fx = {k, at: now()}; }, race = buzzRace((id, k) => { const S = G.S; if (S.phase !== "buzz" || S.k !== k || !G.P(id)) return; S.who = id; S.phase = "answer"; fx("buzz"); G.timer(ANSWER); G.commit(); });
  const remember = () => { const {back, ...S} = G.S; G.S.back = structuredClone(S); }; // one step back, for a wrong click on Right or Wrong
  function back() { const S = G.S; if (!S.back) return; const old = S.back, was = new Map(old.players.map(p => [p.id, p])); G.S = {...old, back: null, rev: S.rev, players: S.players.map(p => was.get(p.id) || p)}; if (G.S.endsAt) G.timer(ANSWER); G.commit(); }
  function deal() { const S = G.S; S.cats = Array.from({length: 6}, () => G.draw(x => x.q.length === 5)); S.done = []; S.wild = R.wild(S.round, Math.random); clear(); S.phase = "board"; }
  function clear() { Object.assign(G.S, {open: null, sel: null, who: null, out: [], bet: 0, right: false, endsAt: 0, nextAt: 0, k: uid()}); }
  function start() { const S = G.S; if (S.players.length < 2) return toast("Big Board needs at least two players."); if (!loaded()) return; G.newGame(); S.back = null; S.pick = S.players[Math.floor(Math.random() * S.players.length)].id; deal(); G.commit(); }
  function open(c, r) { const S = G.S; if (S.phase !== "board" || !S.cats[c]?.q[r] || gone(c, r)) return; clear(); S.back = null; S.open = {c, r}; if (isWild(c, r) && G.P(S.pick)) { S.phase = "wager"; S.who = S.pick; fx("wild"); G.timer(BET); } else S.phase = "read"; G.commit(); }
  function buzzers() { const S = G.S; if (!["read", "answer"].includes(S.phase)) return; S.phase = "buzz"; S.who = null; G.timer(BUZZ); S.opensAt = now() + WAKE; S.endsAt += WAKE; G.commit(); } // the phones open together, a moment after they hear about it
  function setBet(n) { const S = G.S; if (S.phase !== "wager") return; S.bet = R.bet(n, 5, R.most(G.P(S.who)?.score || 0, S.round)); S.phase = "answer"; G.timer(ANSWER * 2); G.commit(); }
  function judge(ok, late) { // late: the clock ran out, so nobody pressed anything
    const S = G.S, p = G.P(S.who); if (S.phase !== "answer" || !p) return; remember(); p.score += ok ? worth() : -worth(); fx(ok ? "right" : "wrong");
    if (ok) { S.right = true; S.pick = p.id; return reveal(); } S.out.push(p.id); if (S.bet || S.players.every(x => S.out.includes(x.id))) return reveal(late); buzzers();
  }
  function nobody(late) { const S = G.S; if (S.phase !== "buzz") return; S.who = null; fx("time"); reveal(late); }
  function reveal(late) { G.S.phase = "reveal"; G.S.endsAt = 0; G.S.nextAt = late ? now() + SHOW * 1000 : 0; G.S.k = uid(); G.commit(); }
  const loaded = () => G.ready() || (toast("Clues are still loading. Try again in a second."), false);
  function next() { const S = G.S; if (S.phase !== "reveal" || (S.done.length >= 29 && !loaded())) return; S.done.push(`${S.open.c}-${S.open.r}`); S.back = null; clear(); if (S.done.length >= 30) return endBoard(); S.phase = "board"; G.commit(); }
  function endBoard() {
    const S = G.S; clear(); S.back = null; if (S.round < S.rounds) { S.round++; S.pick = [...S.players].sort((a, b) => a.score - b.score)[0].id; deal(); return G.commit(); }
    S.order = R.finalists(S.players); if (!S.order.length) { S.last = null; S.phase = "over"; return G.commit(); }
    S.last = G.draw(x => x.q.length === 1); Object.assign(S, {bets: {}, ans: {}, marks: {}, show: 0, phase: "bets"}); fx("wild"); G.timer(LAST); G.commit();
  }
  function askLast() { const S = G.S; if (S.phase !== "bets") return; for (const id of S.order) S.bets[id] ??= 0; S.phase = "last"; G.timer(LAST); G.commit(); }
  function showLast() { const S = G.S; if (S.phase !== "last") return; S.phase = "show"; S.endsAt = 0; S.k = uid(); G.commit(); }
  function mark(ok) { const S = G.S, id = S.order[S.show], p = G.P(id); if (S.phase !== "show" || S.marks[id] != null || !p) return; remember(); S.marks[id] = ok; p.score += (ok ? 1 : -1) * S.bets[id]; fx(ok ? "right" : "wrong"); S.k = uid(); G.commit(); }
  function nextLast() { const S = G.S; if (S.phase !== "show" || S.marks[S.order[S.show]] == null) return; S.back = null; if (++S.show >= S.order.length) S.phase = "over"; S.k = uid(); G.commit(); }

  // the host types a player's real total. Undo's copy moves by the same amount, so undoing a judgement keeps the fix
  function setScore(id, text) { const S = G.S, p = G.P(id), n = BallparkRules.parse(text); if (!p || n == null) return false; if (n === p.score) return true; const by = n - p.score, old = S.back?.players.find(x => x.id === id); p.score = n; if (old) old.score += by;
    if (S.phase === "bets") { const order = R.finalists(S.players); if (order.length) { S.order = order; delete S.bets[id]; } } // more or less money to bet with, so they bet again
    G.commit(true); return true; } // quiet: redrawing here would swallow the click that left the box
  G.app.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset.fix) e.target.blur(); });
  G.app.addEventListener("focusout", e => { const t = e.target, id = t.dataset.fix; if (!id || G.drawing || G.view !== "host") return; if (!setScore(id, t.value)) toast("Type the score as a number, like 400 or -200."); t.value = G.P(id)?.score ?? ""; });
  const ranked = () => [...G.S.players].sort((a, b) => b.score - a.score), catName = () => esc(G.S.cats[G.S.open.c].title);
  const table = () => `<h3>Money</h3><table class="ptable"><thead><tr><th>Player</th><th class="n">Total</th></tr></thead><tbody>${ranked().map(p => `<tr class="${p.id === G.S.who ? "cur" : ""}"><td>${esc(p.name)}</td><td class="n">${fixing ? `<input class="fld bbfix" data-fix="${esc(p.id)}" value="${p.score}" autocomplete="off" aria-label="${esc(p.name)}'s money">` : cash(p.score)}</td></tr>`).join("")}</tbody></table>${G.S.players.length ? `<button class="ghost-cta" data-rg="fix">${fixing ? "Done fixing scores" : "Fix scores"}</button>` : ""}${G.S.back ? `<button class="ghost-cta" data-rg="back">Undo the last right or wrong</button>` : ""}`;
  const card = (q, a) => `<div class="qcard"><p class="q">${esc(q)}</p><p class="a"><span>Answer</span><b>${esc(a)}</b></p></div>`, yesNo = (a, extra = ["", ""]) => `<div class="pad"><button class="key ok" data-rg="${a[0]}" ${extra[0]}>Right</button><button class="key no" data-rg="${a[1]}" ${extra[1]}>Wrong</button></div>`;
  function host() {
    const S = G.S, who = `<b>${esc(G.nm(S.who))}</b>`;
    if (S.phase === "lobby") { const n = S.players.length; return G.frame(n > 1 ? "When everyone's in, click <b>Start Big Board</b>." : "Players go to the player link on their phones and type the code on the TV. You need at least two.", `<h3>Big Board</h3><p class="note">Pick a clue, read it out, and the first to buzz gets to answer. Right wins the money, wrong loses it. Everyone who has money bets on one last question.</p><div class="setg"><label>Length<select class="fld" data-rgset="rounds"><option value="1" ${S.rounds === 1 ? "selected" : ""}>One board, about 25 minutes</option><option value="2" ${S.rounds === 2 ? "selected" : ""}>Two boards, the second worth double</option></select></label></div><button class="big-cta" data-rg="start" ${n > 1 ? "" : "disabled"}>${n > 1 ? "Start Big Board" : "Waiting for players"}</button>`, `<h3>Players <small>${n} joined</small></h3>${G.players()}`); }
    if (S.phase === "board") return G.frame(`<b>${esc(G.nm(S.pick))}</b> picks a clue on their phone, or says it out loud and you click it.`, `<div class="bbhost">${S.cats.map((c, i) => `<b class="${S.sel === i ? "sel" : ""}">${esc(c.title)}</b>`).join("")}${[0, 1, 2, 3, 4].map(r => S.cats.map((c, i) => `<button data-rg="open" data-c="${i}" data-r="${r}" ${gone(i, r) ? "disabled" : ""} aria-label="${esc(c.title)} for ${cash(R.value(r, S.round))}">${gone(i, r) ? "" : cash(R.value(r, S.round))}</button>`).join("")).join("")}</div><button class="ghost-cta" data-rg="toLast">${S.round < S.rounds ? "Skip to the second board" : "Skip to the last question"}</button>`, table());
    if (S.phase === "wager") return G.frame(`Wild card! ${who} bets on their phone before seeing the clue.`, `<h3>${catName()}</h3><p class="note">${who} can bet from $5 to ${cash(R.most(G.P(S.who)?.score || 0, S.round))}. Only they get to answer this one.</p><button class="big-cta" data-rg="skipBet">Bet ${cash(worth())} for them</button>`, table());
    if (S.open) { const [q, a] = clue(), top = `<h3>${catName()} <small>${cash(worth())}</small></h3>${card(q, a)}`;
      if (S.phase === "read") return G.frame("Read the clue out loud, then open the buzzers.", `${top}<button class="big-cta" data-rg="buzzers">Open the buzzers</button>`, table());
      if (S.phase === "buzz") return G.frame(`The buzzers are open.${S.out.length ? ` ${S.out.map(G.nm).map(esc).join(", ")} already had a go.` : ""}`, `${top}<button class="big-cta" data-rg="nobody">Nobody knows it, show the answer</button>`, table());
      if (S.phase === "answer") return G.frame(`${S.bet ? `Read the clue to ${who}.` : `${who} buzzed first.`} Did they get it?`, `${top}${yesNo(["right", "wrong"])}`, table());
      if (S.phase === "reveal") return G.frame(S.right ? `${who} wins ${cash(worth())} and picks next.` : S.nextAt ? "Time ran out. Read out the answer, and the game goes on by itself." : "Read out the answer, then go on.", `${top}<button class="big-cta" data-rg="next">${S.done.length < 29 ? "Back to the board" : S.round < S.rounds ? "Second board" : "Last question"}</button>`, table()); }
    if (S.phase === "bets") return G.frame("Read out the category. Everyone with money bets on their phone before they see the question.", `<h3>Last question: ${esc(S.last.title)}</h3>${G.dots(Object.keys(S.bets))}<button class="big-cta" data-rg="askLast">Show the question now</button><p class="note">Anyone who hasn't bet will bet nothing.</p>`, table());
    if (S.phase === "last") return G.frame("Read the question out loud. Everyone types their answer.", `${card(...S.last.q[0])}${G.dots(Object.keys(S.ans))}<button class="big-cta" data-rg="showLast">Time's up</button>`, table());
    if (S.phase === "show") { const id = S.order[S.show], m = S.marks[id]; return G.frame(m == null ? `Read out <b>${esc(G.nm(id))}</b>'s answer. Is it right?` : `${esc(G.nm(id))} bet ${cash(S.bets[id])}.`, `<h3>${esc(G.nm(id))} said</h3><p class="bbsaid">${esc(S.ans[id] || "Nothing")}</p>${card(...S.last.q[0])}${m == null ? yesNo(["mark", "mark"], [`data-ok="1"`, `data-ok="0"`]) : `<button class="big-cta" data-rg="nextLast">${S.show + 1 < S.order.length ? "Next player" : "See the final scores"}</button>`}`, table()); }
    const top = ranked()[0]; return G.frame(`<b>${esc(top?.name || "")}</b> wins. Play again, or pick another game.`, `<h3>${esc(top?.name || "")} wins</h3><button class="big-cta" data-rg="start">Play again</button>`, table());
  }
  let heard = 0;
  function sound() { const f = G.S.fx; if (!f || f.at === heard) return; heard = f.at; if (AU.on && now() - f.at < 3000) ({buzz: () => { SFX.thump(); SFX.ding(); }, wild: SFX.sting, right: () => SFX.correct(6), wrong: SFX.strike, time: SFX.whoosh})[f.k]?.(); }
  function tv() {
    const S = G.S, who = esc(G.nm(S.who)), head = (t, r = "") => `<div class="subtop"><div class="kicker">${t}</div>${G.clockTV()}<div class="kicker">${r}</div></div>`; sound();
    const strip = `<ul class="bbmoney ${crowd(S.players.length)}">${ranked().map(p => `<li class="${p.id === (S.phase === "board" ? S.pick : S.phase === "show" ? S.order[S.show] : S.who) ? "on" : ""}"><span>${esc(p.name)}</span><b>${cash(p.score)}</b></li>`).join("")}</ul>`;
    if (S.phase === "lobby") return G.tvFrame(`<div class="hero"><div class="kicker">Be first to buzz</div><div class="huge">Big <span class="lit-cyan">Board</span></div><div class="sub">${S.players.length ? `<b>${S.players.length}</b> joined: ${S.players.map(p => esc(p.name)).join(", ")}` : "Join on your phone"}</div></div>`);
    if (S.phase === "board") return G.tvFrame(`<div class="bbgrid">${S.cats.map((c, i) => `<b class="${S.sel === i ? "sel" : ""}">${esc(c.title)}</b>`).join("")}${[0, 1, 2, 3, 4].map(r => S.cats.map((c, i) => `<i class="${gone(i, r) ? "gone" : ""}">${gone(i, r) ? "" : cash(R.value(r, S.round))}</i>`).join("")).join("")}</div>${strip}`, head(`${esc(G.nm(S.pick))} picks`, S.rounds > 1 ? `Board ${S.round} of ${S.rounds}` : ""));
    if (S.phase === "wager") return G.tvFrame(`<div class="bbclue"><small>${catName()}</small><p class="big">Wild card</p><em>${who} is choosing how much to bet</em></div>${strip}`, head("Only one player answers"));
    if (S.open) { const [q, a] = clue(), say = S.phase === "read" ? "Listen first" : S.phase === "buzz" ? `<span class="bbgo">Buzz now</span>` : S.phase === "answer" ? `${who}, what's your answer?` : S.right ? `${who} wins ${cash(worth())}` : "Nobody got it";
      return G.tvFrame(`<div class="bbclue"><small>${catName()} for ${cash(worth())}</small><p>${esc(q)}</p>${S.phase === "reveal" ? `<b>${esc(a)}</b>` : ""}</div><div class="bbsay ${S.phase}">${say}</div>${strip}`, head(S.bet ? "Wild card" : "")); }
    if (S.phase === "bets") return G.tvFrame(`<div class="bbclue"><small>Last question</small><p class="big">${esc(S.last.title)}</p><em>Bet on your phone before you see it</em></div>${strip}`, head("Last question", G.dots(Object.keys(S.bets))));
    if (S.phase === "last") return G.tvFrame(`<div class="bbclue"><small>${esc(S.last.title)}</small><p>${esc(S.last.q[0][0])}</p></div><div class="bbsay">Type your answer on your phone</div>${strip}`, head("Last question", G.dots(Object.keys(S.ans))));
    if (S.phase === "show") { const id = S.order[S.show], m = S.marks[id]; return G.tvFrame(`<div class="bbclue"><small>${esc(G.nm(id))} said</small><p class="big">${esc(S.ans[id] || "Nothing")}</p>${m == null ? "" : `<em>${m ? "Right, and wins" : "Wrong, and loses"} ${cash(S.bets[id])}</em>`}</div>${strip}`, head("Last question")); }
    const top = ranked(); return G.tvFrame(`<div class="hero"><div class="kicker">Big Board champion</div><div class="huge lit-gold">${esc(top[0]?.name || "")}</div>${S.last ? `<div class="sub">The last answer was <b>${esc(S.last.q[0][1])}</b></div>` : ""}</div>${strip}`);
  }
  return {...G.api, get S() { return G.S; }, extra: id => { const x = G.api.extra(id); return x.pts == null ? x : {...x, cash: 1}; },
    card(id) { const S = G.S, w = (h, p) => ({t: "wait", h, p}), me = S.who === id, buzz = (on, p) => ({t: "buzz", k: S.k, h: clue()[0], p, on, at: S.opensAt, left: on ? G.left() : 0});
      if (S.phase === "lobby") return w("You're in", "Big Board starts soon.");
      if (S.phase === "board") { if (S.pick !== id) return w(`${G.nm(S.pick)} is picking`, "Get your thumb ready.");
        if (S.sel == null) return {t: "choose", k: S.k, h: "Pick a category", opts: S.cats.flatMap((c, i) => [0, 1, 2, 3, 4].every(r => gone(i, r)) ? [] : [[String(i), c.title]])};
        return {t: "choose", k: S.k, h: S.cats[S.sel].title, p: "For how much?", opts: [...[0, 1, 2, 3, 4].filter(r => !gone(S.sel, r)).map(r => [String(r), cash(R.value(r, S.round))]), [String(OTHER), "Pick a different category"]]}; }
      if (S.phase === "wager") return me ? {t: "num", k: S.k, q: `Wild card! Bet $5 to ${cash(R.most(G.P(id).score, S.round))} on ${S.cats[S.open.c].title}`, lab: "Your bet", left: G.left()} : w("Wild card", `${G.nm(S.who)} is betting. Only they answer this one.`);
      if (S.phase === "read") return buzz(false, "Listen to the clue. The button wakes up when the host has read it.");
      if (S.phase === "buzz") return S.out.includes(id) ? w("You've had your go", "Someone else can still get it.") : buzz(true, "Tap as soon as you know it.");
      if (S.phase === "answer") return me ? {...w("You're up", S.bet ? "Say your answer out loud." : "You buzzed first. Say your answer out loud."), buzz: S.k} : w(`${G.nm(S.who)} is answering`, S.bet || S.out.includes(id) ? "Look at the TV." : "If they're wrong, you can buzz again.");
      if (S.phase === "reveal") return w(clue()[1], S.right ? (me ? `You win ${cash(worth())}. You pick next.` : `${G.nm(S.who)} got it.`) : "Nobody got it.");
      const i = S.order.indexOf(id); if (["bets", "last", "show"].includes(S.phase) && i < 0) return w("Last question", "You need money to bet, so sit back and watch this one.");
      if (S.phase === "bets") return {t: "num", k: S.k, q: `Last question: ${S.last.title}. How much of your ${cash(G.P(id).score)} will you bet?`, lab: "Your bet", done: S.bets[id] != null, mine: S.bets[id] == null ? "" : cash(S.bets[id]), left: G.left()};
      if (S.phase === "last") return {t: "text", k: S.k, h: S.last.q[0][0], p: `You bet ${cash(S.bets[id] || 0)}.`, max: 60, done: S.ans[id] != null, mine: S.ans[id] || "", left: G.left()};
      if (S.phase === "show") return w(S.marks[id] == null ? "Answers are in" : S.marks[id] ? `You won ${cash(S.bets[id])}` : `You lost ${cash(S.bets[id])}`, "Look at the TV.");
      return w("Game over", "Look at the TV."); },
    input(id, m) { const S = G.S; if (G.view !== "host" || m.k !== S.k || !G.P(id)) return;
      if (S.phase === "board" && S.pick === id && Number.isInteger(m.pick)) { if (S.sel == null) { if (!S.cats[m.pick]) return; S.sel = m.pick; } else if (m.pick === OTHER) S.sel = null; else return open(S.sel, m.pick); S.k = uid(); return G.commit(); }
      if (S.phase === "buzz" && !S.out.includes(id)) return race(S.k, id, m.b, S.opensAt);
      if (S.phase === "wager" && S.who === id && R.bet(m.text, 0, 1) != null) return setBet(m.text);
      if (S.phase === "bets" && S.order.includes(id) && S.bets[id] == null) { const n = R.bet(m.text, 0, G.P(id).score); if (n == null) return; S.bets[id] = n; return S.order.every(i => S.bets[i] != null) ? askLast() : G.commit(); }
      if (S.phase === "last" && S.order.includes(id) && S.ans[id] == null) { const t = String(m.text ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 60); if (!t) return; S.ans[id] = t; return S.order.every(i => S.ans[i] != null) ? showLast() : G.commit(); } }
  };
})();
/* setup screen and final screens are the same for all three */
function partyGame(o) {
  const G = roundGame(o), least = 3;
  G.top = () => [...G.S.players].sort((a, b) => b.score - a.score);
  G.begin = first => { if (G.S.players.length < least) return toast(`${o.title} needs at least three players.`); if (!G.ready()) return toast("Still loading. Try again in a second."); G.newGame(); first(); };
  G.finish = res => { const S = G.S; S.res = res; for (const p of S.players) p.score += res[p.id] || 0; S.phase = "reveal"; S.endsAt = 0; G.commit(); };
  G.oddOne = () => { const {odd, votes} = G.S; for (const [v, t] of Object.entries(votes)) if (t === odd) G.credit(v, "eye"); else if (v !== odd) G.credit(odd, "liar"); G.finish(PartyRules.sketch(odd, votes)); }; // Odd Sketch and Impostor: who found the odd one out
  G.next = again => { const S = G.S; if (S.round >= S.rounds) { S.phase = "over"; S.endsAt = 0; return G.commit(); } S.round++; again(); };
  G.lobbyHost = about => { const S = G.S, ok = S.players.length >= least; return G.frame(ok ? `When everyone's in, click <b>Start ${o.title}</b>.` : "Players go to the player link on their phones and type the code on the TV. You need at least three.", `<h3>${o.title}</h3><p class="note">${about}</p>${G.settings()}<button class="big-cta" data-rg="start" ${ok ? "" : "disabled"}>${ok ? `Start ${o.title}` : "Needs three players"}</button>`, `<h3>Players <small>${S.players.length} joined</small></h3>${G.players()}`); };
  G.overHost = () => G.frame(`<b>${esc(G.top()[0]?.name || "")}</b> wins. Play again, or pick another game.`, `<h3>${esc(G.top()[0]?.name || "")} wins</h3><button class="big-cta" data-rg="start">Play again</button>`, G.board());
  G.nextBtn = () => `<button class="big-cta" data-rg="next">${G.S.round >= G.S.rounds ? "See the final scores" : "Next round"}</button>`;
  G.head = ids => `<div class="subtop"><div class="kicker">Round ${G.S.round} of ${G.S.rounds}</div>${G.clockTV()}<div class="kicker">${ids ? G.dots(ids) : ""}</div></div>`;
  G.lobbyTV = (a, b, line) => G.tvFrame(`<div class="hero"><div class="huge">${a} <span class="lit-cyan">${b}</span></div><div class="sub">${G.S.players.length ? `<b>${G.S.players.length}</b> joined: ${G.S.players.map(p => esc(p.name)).join(", ")}` : line}</div></div>`);
  G.overTV = line => G.tvFrame(`<div class="hero"><div class="sub">${line}</div><div class="huge lit-gold">${esc(G.top()[0]?.name || "")}</div><div class="sub">${G.top().map(p => `${esc(p.name)} ${p.score}`).join(" · ")}</div></div>`);
  G.wait = (h, p) => ({t: "wait", h, p});
  G.ptsCard = (id, h, first = "") => G.wait(h, first + (G.S.res?.[id] ? `+${G.S.res[id]} points this round.` : "No points this round."));
  return G;
}
// Answers on the TV: more columns and smaller type as the crowd grows, so 24 still fit
const crowd = n => n > 12 ? "c3" : n > 6 ? "c2" : "";
const VOTE_TIME = 30;

window.HA = (() => {
  const G = partyGame({slot: "ha", title: "Last Laugh", data: "laugh.json", fresh: k => ({sec: k?.sec || 60, rounds: k?.rounds || 5, prompt: {text: ""}, ans: {}, order: [], votes: {}, res: null}), turn: S => S.phase === "write" ? {m: S.ans} : S.phase === "vote" && {m: S.votes}, onTick: () => { const S = G.S; if (["write", "vote"].includes(S.phase) && now() > S.endsAt + 800) go(); },
    phases: {host, tv, act(a) { if (a === "start") G.begin(ask); if (a === "go") go(); if (a === "next") G.next(ask); }}});
  function ask() { Object.assign(G.S, {prompt: {text: G.draw()}, ans: {}, order: [], votes: {}, res: null, phase: "write"}); G.timer(G.S.sec); G.commit(); }
  function go() { const S = G.S;
    if (S.phase === "write") { S.order = Object.keys(S.ans).filter(G.P).sort(() => Math.random() - .5); if (S.order.length < 2) return G.finish({}); S.phase = "vote"; G.timer(VOTE_TIME); return G.commit(); }
    if (S.phase === "vote") { for (const [v, a] of Object.entries(S.votes)) if (v !== a) G.credit(a, "funny"); G.finish(PartyRules.laugh(S.votes)); } }
  const votes = id => Object.values(G.S.votes).filter(v => v === id).length, ranked = () => [...G.S.order].sort((a, b) => votes(b) - votes(a));
  function host() { const S = G.S;
    if (S.phase === "lobby") return G.lobbyHost("Everyone gets the same silly prompt and types the funniest answer they can. Then everyone votes for a favourite, without knowing who wrote it. A point for every vote, and 2 more for the favourite.");
    if (S.phase === "write") return G.frame("Read the prompt out loud. Everyone types a funny answer on their phone.", `<div class="qcard"><p class="q">${esc(S.prompt.text)}</p></div>${G.dots(Object.keys(S.ans))}<button class="big-cta" data-rg="go">Move on to voting</button>`, G.board());
    if (S.phase === "vote") return G.frame("Read every answer out loud, in your best voice. Then everyone votes on their phone.", `<h3>${esc(S.prompt.text)}</h3><ol class="wbopts">${S.order.map(id => `<li>${esc(S.ans[id])}</li>`).join("")}</ol>${G.dots(Object.keys(S.votes))}<button class="big-cta" data-rg="go">Show the votes</button>`, G.board());
    if (S.phase === "reveal") return G.frame("Read out who wrote the favourite, then go on.", `<h3>${esc(S.prompt.text)}</h3><ol class="wbopts">${ranked().map(id => `<li>${esc(S.ans[id])} <small>${esc(G.nm(id))} · ${votes(id)} vote${votes(id) === 1 ? "" : "s"}</small></li>`).join("") || "<li>Not enough answers this time</li>"}</ol>${G.nextBtn()}`, G.board(S.res));
    return G.overHost(); }
  function tv() { const S = G.S, word = `<div class="subq">${esc(S.prompt.text)}</div>`;
    if (S.phase === "lobby") return G.lobbyTV("Last", "Laugh", "Join on your phone");
    if (S.phase === "write") return G.tvFrame(`${word}<div class="sub center">Type your funniest answer on your phone</div>`, G.head(Object.keys(S.ans)));
    if (S.phase === "vote") return G.tvFrame(`${word}<ol class="wbtv ${crowd(S.order.length)}">${S.order.map(id => `<li>${esc(S.ans[id])}</li>`).join("")}</ol>`, G.head(Object.keys(S.votes)));
    if (S.phase === "reveal") { const top = votes(ranked()[0]); return G.tvFrame(`${word}${S.order.length ? `<ol class="wbtv rev ${crowd(S.order.length)}">${ranked().map(id => `<li class="${top && votes(id) === top ? "real" : ""}">${esc(S.ans[id])}<small>${esc(G.nm(id))} · ${votes(id)} vote${votes(id) === 1 ? "" : "s"}</small></li>`).join("")}</ol>` : `<div class="sub center">Not enough answers this time</div>`}`, G.head()); }
    return G.overTV("The funniest person here"); }
  return {...G.api,
    card(id) { const S = G.S;
      if (S.phase === "lobby") return G.wait("You're in", "Last Laugh starts soon.");
      if (S.phase === "write") return {t: "text", k: S.k, h: S.prompt.text, p: "Make them laugh. Short is good.", max: 80, done: S.ans[id] != null, left: G.left()};
      if (S.phase === "vote") return {t: "choose", k: S.k, h: "Which one is funniest?", opts: S.order.map((a, i) => [String(i), S.ans[a]]).filter((_, i) => S.order[i] !== id), done: S.votes[id] != null, left: G.left()};
      return S.phase === "reveal" ? G.ptsCard(id, "Look at the TV", S.order.includes(id) ? `${votes(id) || "No"} vote${votes(id) === 1 ? "" : "s"} for yours. ` : "") : G.wait("Game over", "Look at the TV."); },
    input(id, m) { const S = G.S; if (G.view !== "host" || m.k !== S.k || !G.P(id)) return;
      if (S.phase === "write" && S.ans[id] == null) { const t = String(m.text ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80); if (!t) return; S.ans[id] = t; return S.players.every(p => S.ans[p.id] != null) ? go() : G.commit(); }
      if (S.phase === "vote" && S.votes[id] == null) { const a = S.order[m.pick]; if (!Number.isInteger(m.pick) || !a || a === id) return; S.votes[id] = a; S.players.every(p => S.votes[p.id] != null) ? go() : G.commit(); } }
  };
})();

window.SK = (() => {
  const R = PartyRules, INK_GRACE = 2500; // phones send what they have when time runs out; give it a moment to arrive
  const G = partyGame({slot: "sk", title: "Odd Sketch", data: "sketch.json", fresh: k => ({sec: k?.sec || 60, rounds: k?.rounds || 5, same: {text: ""}, diff: {text: ""}, odd: null, draws: {}, order: [], votes: {}, res: null}), turn: S => S.phase === "draw" ? {m: S.draws, fix: false} : S.phase === "vote" && {m: S.votes}, onTick: () => { const S = G.S; if ((S.phase === "draw" && now() > S.endsAt + INK_GRACE) || (S.phase === "vote" && now() > S.endsAt + 800)) go(); },
    phases: {host, tv, act(a) { if (a === "start") G.begin(ask); if (a === "go") go(); if (a === "next") G.next(ask); }}});
  function ask() { const S = G.S, r = G.draw(), f = Math.random() < .5 ? 0 : 1; Object.assign(S, {same: {text: r[f]}, diff: {text: r[1 - f]}, odd: S.players[Math.floor(Math.random() * S.players.length)].id, draws: {}, order: [], votes: {}, res: null, phase: "draw"}); G.timer(S.sec); G.commit(); }
  function go() { const S = G.S;
    if (S.phase === "draw") { S.order = Object.keys(S.draws).filter(G.P).sort(() => Math.random() - .5); if (S.order.length < 3 || !S.order.includes(S.odd)) return G.finish({}); S.phase = "vote"; G.timer(VOTE_TIME); return G.commit(); }
    if (S.phase === "vote") G.oddOne(); }
  // the grid shape that gives the biggest drawings, in TV units (the screen is about 100 by 56)
  const gridTV = n => { let best = [1, 0]; for (let c = 1; c <= n; c++) { const s = Math.min(90 / c - 1.5, 36 / Math.ceil(n / c) - 5); if (s > best[1]) best = [c, s]; } return `--c:${best[0]};--s:${best[1].toFixed(2)}`; };
  const pic = (id, cap, cls = "") => `<figure class="${cls}"><svg viewBox="-12 -12 536 536" role="img" aria-label="Drawing by ${esc(G.nm(id))}"><path d="${R.path(G.S.draws[id])}"/></svg><figcaption>${esc(G.nm(id))}${cap ? `<small>${cap}</small>` : ""}</figcaption></figure>`;
  const picked = id => { const n = Object.values(G.S.votes).filter(v => v === id).length; return `${n} vote${n === 1 ? "" : "s"}`; };
  const briefs = () => `Everyone drew <b class="lit-cyan">${esc(G.S.same.text)}</b>. <b class="lit-gold">${esc(G.nm(G.S.odd))}</b> got <b class="lit-gold">${esc(G.S.diff.text)}</b>.`;
  const spoiled = () => `Not enough drawings to vote on this time.`;
  function host() { const S = G.S;
    if (S.phase === "lobby") return G.lobbyHost("Everyone draws the same thing on their phone, except one person who secretly got something slightly different. Nobody is told who, not even them. Vote for the odd one: 2 points for spotting them, and they get 1 for every player they fool.");
    if (S.phase === "draw") return G.frame("Tell everyone to draw what's on their phone and keep it secret.", `<div class="qcard"><p class="q">Everyone is drawing</p><p class="a"><span>Only you can see this</span><b>${esc(S.same.text)}, and one ${esc(S.diff.text)}</b></p></div>${G.dots(Object.keys(S.draws))}<button class="big-cta" data-rg="go">Show the drawings</button>`, G.board());
    if (S.phase === "vote") return G.frame("Ask each artist to explain their drawing without naming it. Then everyone votes for the odd one.", `<h3>Who got something different?</h3><div class="skgrid">${S.order.map(id => pic(id)).join("")}</div>${G.dots(Object.keys(S.votes))}<button class="big-cta" data-rg="go">Show the answer</button>`, G.board());
    if (S.phase === "reveal") return G.frame("Read out who was the odd one, then go on.", `<h3>${S.order.length < 3 || !S.order.includes(S.odd) ? spoiled() : briefs()}</h3>${G.nextBtn()}`, G.board(S.res));
    return G.overHost(); }
  function tv() { const S = G.S, wall = rev => `<div class="skwall" style="${gridTV(S.order.length)}">${S.order.map(id => pic(id, rev ? picked(id) : "", rev && id === S.odd ? "odd" : "")).join("")}</div>`;
    if (S.phase === "lobby") return G.lobbyTV("Odd", "Sketch", "Join on your phone");
    if (S.phase === "draw") return G.tvFrame(`<div class="hero"><div class="huge">Draw it</div><div class="sub">Look at your phone and keep it secret. One of you got something different, and you won't know if it's you.</div></div>`, G.head(Object.keys(S.draws)));
    if (S.phase === "vote") return G.tvFrame(`${wall()}<div class="sub center">Who got something different? Vote on your phone</div>`, G.head(Object.keys(S.votes)));
    if (S.phase === "reveal") return G.tvFrame(S.order.length < 3 || !S.order.includes(S.odd) ? `<div class="subq">${spoiled()}</div>` : `${wall(true)}<div class="sub center">${briefs()}</div>`, G.head());
    return G.overTV("Sharpest eye in the room"); }
  return {...G.api,
    card(id) { const S = G.S;
      if (S.phase === "lobby") return G.wait("You're in", "Odd Sketch starts soon.");
      if (S.phase === "draw") return {t: "draw", k: S.k, h: `Draw ${id === S.odd ? S.diff.text : S.same.text}`, p: "Use a finger. Don't say what it is.", done: S.draws[id] != null, left: G.left()};
      if (S.phase === "vote") return {t: "choose", k: S.k, h: "Who got something different?", opts: S.order.map((a, i) => [String(i), a === id ? `${G.nm(a)} (me)` : G.nm(a)]), done: S.votes[id] != null, left: G.left()};
      if (S.phase === "reveal") return G.ptsCard(id, id === S.odd ? "You were the odd one" : `It was ${G.nm(S.odd)}`);
      return G.wait("Game over", "Look at the TV."); },
    input(id, m) { const S = G.S; if (G.view !== "host" || m.k !== S.k || !G.P(id)) return;
      if (S.phase === "draw" && S.draws[id] == null) { if (!R.unpack(m.ink)) return; S.draws[id] = m.ink; return S.players.every(p => S.draws[p.id] != null) ? go() : G.commit(); }
      if (S.phase === "vote" && S.votes[id] == null) { const a = S.order[m.pick]; if (!Number.isInteger(m.pick) || !a) return; S.votes[id] = a; S.players.every(p => S.votes[p.id] != null) ? go() : G.commit(); } }
  };
})();

window.WW = (() => {
  const G = partyGame({slot: "ww", title: "Who Would", data: "would.json", fresh: k => ({sec: k?.sec || 20, prompt: {text: ""}, order: [], votes: {}, res: null}), turn: S => S.phase === "vote" && {m: S.votes}, onTick: () => { const S = G.S; if (S.phase === "vote" && now() > S.endsAt + 800) go(); },
    phases: {host, tv, act(a) { if (a === "start") G.begin(ask); if (a === "go") go(); if (a === "next") G.next(ask); }}});
  function ask() { const S = G.S; Object.assign(S, {prompt: {text: G.draw()}, order: S.players.map(p => p.id), votes: {}, res: null, phase: "vote"}); G.timer(S.sec); G.commit(); }
  function go() { if (G.S.phase !== "vote") return; for (const t of Object.values(G.S.votes)) G.credit(t, "star"); G.finish(PartyRules.would(G.S.votes)); }
  const line = () => `Who would ${esc(G.S.prompt.text)}?`;
  const tally = () => G.S.order.map(id => [id, Object.values(G.S.votes).filter(v => v === id).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  function host() { const S = G.S;
    if (S.phase === "lobby") return G.lobbyHost("A question like \"Who would survive a zombie apocalypse?\" comes up, and everyone picks a friend on their phone. You score 2 for picking the same person as the biggest group, so think like the room.");
    if (S.phase === "vote") return G.frame("Read the question out loud. Everyone picks a person on their phone.", `<div class="qcard"><p class="q">${line()}</p></div>${G.dots(Object.keys(S.votes))}<button class="big-cta" data-rg="go">Show the votes</button>`, G.board());
    if (S.phase === "reveal") return G.frame("Ask the winner to defend themselves, then go on.", `<h3>${line()}</h3><ol class="wbopts">${tally().map(([id, n]) => `<li>${esc(G.nm(id))} <small>${n} vote${n === 1 ? "" : "s"}</small></li>`).join("") || "<li>Nobody voted</li>"}</ol>${G.nextBtn()}`, G.board(S.res));
    return G.overHost(); }
  function tv() { const S = G.S, q = `<div class="subq">${line()}</div>`;
    if (S.phase === "lobby") return G.lobbyTV("Who", "Would", "Join on your phone");
    if (S.phase === "vote") return G.tvFrame(`${q}<div class="sub center">Pick someone on your phone. Match the biggest group to score.</div>`, G.head(Object.keys(S.votes)));
    if (S.phase === "reveal") { const t = tally().slice(0, 6), top = t[0]?.[1] || 1; return G.tvFrame(`${q}${t.length ? `<div class="wwbars">${t.map(([id, n]) => `<div class="${n === top ? "top" : ""}"><b>${esc(G.nm(id))}</b><span><i style="width:${n / top * 100}%"></i></span><em>${n}</em></div>`).join("")}</div>` : `<div class="sub center">Nobody voted</div>`}`, G.head()); }
    return G.overTV("Knows you all too well"); }
  return {...G.api,
    card(id) { const S = G.S;
      if (S.phase === "lobby") return G.wait("You're in", "Who Would starts soon.");
      if (S.phase === "vote") return {t: "choose", k: S.k, h: `Who would ${S.prompt.text}?`, opts: S.order.map((a, i) => [String(i), a === id ? `${G.nm(a)} (me)` : G.nm(a)]), done: S.votes[id] != null, left: G.left()};
      return S.phase === "reveal" ? G.ptsCard(id, "Look at the TV") : G.wait("Game over", "Look at the TV."); },
    input(id, m) { const S = G.S; if (G.view !== "host" || S.phase !== "vote" || m.k !== S.k || !G.P(id) || S.votes[id] != null) return; const a = S.order[m.pick]; if (!Number.isInteger(m.pick) || !a) return; S.votes[id] = a; S.players.every(p => S.votes[p.id] != null) ? go() : G.commit(); }
  };
})();

/* ================= Broken Pencil: draw it, caption it, draw the caption, and see what is left at the end ================= */
const PencilRules = {
  steps: n => Math.min(n, 6), // each story visits this many people, never the same one twice
  book: (player, step, n) => (player + step) % n, // which story a player works on at each step
};
window.PC = (() => {
  const R = PencilRules, P2 = PartyRules, GRACE = 2500;
  const G = partyGame({slot: "pc", title: "Broken Pencil", data: "pencil.json", oneRound: true, fresh: k => ({sec: k?.sec || 60, rounds: 1, order: [], books: [], step: 0, in: [], show: 0, page: 0, votes: {}, res: null}), turn: S => S.phase === "make" ? {m: Object.fromEntries(S.in.map(id => [id, 1])), ids: S.order, fix: false} : S.phase === "vote" && {m: S.votes, ids: S.order}, onTick: () => { const S = G.S; if (S.phase === "make" && now() > S.endsAt + GRACE) next(); if (S.phase === "vote" && now() > S.endsAt + 800) finish(); },
    phases: {host, tv, act(a) { if (a === "start") G.begin(begin); if (a === "go") next(); if (a === "page") page(); if (a === "tally") finish(); }}});
  function begin() { const S = G.S, ids = S.players.map(p => p.id); Object.assign(S, {rounds: 1, order: ids, books: ids.map(() => ({pages: [{text: G.draw(), id: null}]})), step: 1, show: 0, page: 0, votes: {}, res: null}); step(); }
  const total = () => R.steps(G.S.order.length), drawing = () => G.S.step % 2 === 1; // page 0 is the prompt, page 1 a drawing, page 2 a caption...
  function step() { const S = G.S; S.phase = "make"; S.in = []; G.timer(drawing() ? S.sec : Math.max(25, Math.round(S.sec * .6))); G.commit(); }
  const bookOf = id => { const S = G.S, i = S.order.indexOf(id); return i < 0 ? null : S.books[R.book(i, S.step - 1, S.order.length)]; };
  // the page this player works from: a caption when drawing, a drawing when captioning
  const from = id => { const pages = bookOf(id)?.pages || [], kind = drawing() ? "text" : "ink"; for (let i = pages.length - 1; i >= 0; i--) if (pages[i][kind]) return pages[i]; return null; };
  function next() { const S = G.S; for (const id of S.order) { const b = bookOf(id); if (b.pages.length <= S.step) b.pages.push({id, late: true}); } if (S.step >= total()) { S.phase = "show"; S.show = 0; S.page = 0; S.endsAt = 0; return G.commit(); } S.step++; step(); }
  function page() { const S = G.S, b = S.books[S.show]; if (S.page < b.pages.length - 1) S.page++; else if (S.show < S.books.length - 1) { S.show++; S.page = 0; } else { S.phase = "vote"; G.timer(VOTE_TIME); } G.commit(); }
  function finish() { const S = G.S; if (S.phase !== "vote") return; const n = {}; for (const b of Object.values(S.votes)) n[b] = (n[b] || 0) + 1; const top = Math.max(0, ...Object.values(n)); for (const p of S.players) p.score = 0; S.books.forEach((b, i) => b.pages.forEach(x => { const p = G.P(x.id); if (p && n[i]) p.score += n[i]; })); S.books.forEach((b, i) => b.pages.forEach(x => { if (x.ink) for (let j = 0; j < (n[i] || 0); j++) G.credit(x.id, "artist"); })); S.best = top ? +Object.keys(n).find(k => n[k] === top) : 0; S.phase = "over"; S.endsAt = 0; G.commit(); }
  const svg = code => `<svg class="pcink" viewBox="-12 -12 536 536" role="img" aria-label="Drawing"><path d="${P2.path(code)}"/></svg>`;
  const leaf = (x, i) => i === 0 ? `<div class="pcpage first"><small>It started as</small><b>${esc(x.text)}</b></div>` : x.ink ? `<div class="pcpage">${svg(x.ink)}<small>${esc(G.nm(x.id))} drew</small></div>` : x.text ? `<div class="pcpage"><b>${esc(x.text)}</b><small>${esc(G.nm(x.id))} saw</small></div>` : `<div class="pcpage"><b>Ran out of time</b><small>${esc(G.nm(x.id))}</small></div>`;
  const title = b => b.pages[0].text;
  function host() { const S = G.S;
    if (S.phase === "lobby") return G.lobbyHost("Everyone gets a silly scene to draw. Pass it on, and the next person writes what they think it is. The next one draws that, and so on. Then the TV shows what each scene turned into.");
    if (S.phase === "make") return G.frame(drawing() ? "Everyone draws what's on their phone. No letters or numbers." : "Everyone writes what they think the drawing shows.", `<h3>${drawing() ? "Drawing" : "Describing"} <small>step ${S.step} of ${total()}</small></h3>${G.dots(S.in)}<button class="big-cta" data-rg="go">Move on now</button>`, `<h3>Players</h3>${G.players()}`);
    if (S.phase === "show") { const b = S.books[S.show], end = S.page >= b.pages.length - 1; return G.frame("Click through each story on the TV. Leave time to laugh.", `<h3>Story ${S.show + 1} of ${S.books.length}</h3><p class="note">Page ${S.page + 1} of ${b.pages.length}</p><button class="big-cta" data-rg="page">${!end ? "Next page" : S.show < S.books.length - 1 ? "Next story" : "Vote for the best one"}</button>`, `<h3>Players</h3>${G.players()}`); }
    if (S.phase === "vote") return G.frame("Everyone picks the best story on their phone.", `<h3>Best story</h3><ol class="wbopts">${S.books.map(b => `<li>${esc(title(b))}</li>`).join("")}</ol>${G.dots(Object.keys(S.votes))}<button class="big-cta" data-rg="tally">Show the winner</button>`, `<h3>Players</h3>${G.players()}`);
    return G.frame("Play again for new scenes, or pick another game.", `<h3>Best story: ${esc(title(S.books[S.best || 0]))}</h3><button class="big-cta" data-rg="start">Play again</button>`, G.board()); }
  function tv() { const S = G.S, strip = b => `<div class="pcstrip" style="--n:${b.pages.length}">${b.pages.map(leaf).join("")}</div>`;
    if (S.phase === "lobby") return G.lobbyTV("Broken", "Pencil", "Join on your phone");
    if (S.phase === "make") return G.tvFrame(`<div class="hero"><div class="huge">${drawing() ? "Draw it" : "What is it?"}</div><div class="sub">${drawing() ? "Draw what's on your phone. No letters or numbers." : "Someone drew this for you. Write what you think it is."}</div></div>`, `<div class="subtop"><div class="kicker">Step ${S.step} of ${total()}</div>${G.clockTV()}<div class="kicker">${G.dots(S.in)}</div></div>`);
    if (S.phase === "show") { const b = S.books[S.show], x = b.pages[S.page]; return G.tvFrame(`<div class="pcbig">${leaf(x, S.page)}</div>${S.page ? `<div class="pcsmall">${b.pages.slice(0, S.page).map(leaf).join("")}</div>` : ""}`, `<div class="subtop"><div class="kicker">Story ${S.show + 1} of ${S.books.length}</div><span></span><div class="kicker">${S.page + 1} of ${b.pages.length}</div></div>`); }
    if (S.phase === "vote") return G.tvFrame(`<div class="subq">Which story was best?</div><ol class="wbtv ${crowd(S.books.length)}">${S.books.map(b => `<li>${esc(title(b))}</li>`).join("")}</ol>`, `<div class="subtop"><div class="kicker">Vote on your phone</div>${G.clockTV()}<div class="kicker">${G.dots(Object.keys(S.votes))}</div></div>`);
    return G.tvFrame(`<div class="subq">The best story</div>${strip(S.books[S.best || 0])}`); }
  return {...G.api,
    card(id) { const S = G.S;
      if (S.phase === "lobby") return G.wait("You're in", "Broken Pencil starts soon.");
      if (S.phase === "over") return G.wait("That's the lot", "Look at the TV."); if (S.phase === "show") return G.wait("Look at the TV", "See what your scene turned into.");
      if (!S.order.includes(id)) return G.wait("You'll be in the next one", "This set of stories has started.");
      if (S.phase === "vote") return {t: "choose", k: S.k, h: "Which story was best?", opts: S.books.map((b, i) => [String(i), title(b)]), done: S.votes[id] != null, left: G.left()};
      const f = from(id), done = S.in.includes(id), base = {k: S.k, done, left: G.left()};
      return drawing() ? {...base, t: "draw", h: `Draw ${f?.text || "anything you like"}`, p: "No letters or numbers."} : {...base, t: "text", h: "What is this?", p: f ? "Write what you think it shows." : "No drawing arrived. Write anything you like.", max: 60, ink: done ? "" : f?.ink || ""}; },
    input(id, m) { const S = G.S; if (G.view !== "host" || m.k !== S.k || !G.P(id) || !S.order.includes(id)) return;
      if (S.phase === "vote") { if (S.votes[id] != null || !Number.isInteger(m.pick) || !S.books[m.pick]) return; S.votes[id] = m.pick; return S.order.filter(G.P).every(p => S.votes[p] != null) ? finish() : G.commit(); }
      if (S.phase !== "make" || S.in.includes(id)) return; const b = bookOf(id);
      if (drawing()) { if (!P2.unpack(m.ink)) return; b.pages.push({id, ink: m.ink}); } else { const t = String(m.text ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 60); if (!t) return; b.pages.push({id, text: t}); }
      S.in.push(id); S.order.filter(G.P).every(p => S.in.includes(p)) ? next() : G.commit(); }
  };
})();

/* ================= One Lie: two true things and one made up; the room works out which ================= */
window.OL = (() => {
  const G = partyGame({slot: "ol", title: "One Lie", data: null, oneRound: true, fresh: k => ({sec: k?.sec || 90, rounds: 1, facts: {}, order: [], who: null, opts: [], votes: {}, res: null}), turn: S => S.phase === "write" ? {m: S.facts, fix: false} : S.phase === "vote" && {m: S.votes, ids: S.players.map(p => p.id).filter(id => id !== S.who)}, onTick: () => { const S = G.S; if (S.phase === "write" && now() > S.endsAt + 800) go(); if (S.phase === "vote" && now() > S.endsAt + 800) go(); },
    phases: {host, tv, act(a) { if (a === "start") G.begin(ask); if (a === "go") go(); if (a === "next") turn(); }}});
  function ask() { Object.assign(G.S, {phase: "write", facts: {}, order: [], who: null, votes: {}, res: null}); G.timer(G.S.sec); G.commit(); }
  function go() { const S = G.S; if (S.phase === "write") { S.order = Object.keys(S.facts).filter(G.P).sort(() => Math.random() - .5); S.round = 0; S.rounds = Math.max(1, S.order.length); return turn(); } if (S.phase === "vote") { for (const [v, i] of Object.entries(S.votes)) S.opts[i]?.lie ? G.credit(v, "eye") : G.credit(S.who, "liar"); G.finish(score()); } }
  function turn() { const S = G.S; if (S.round >= S.order.length) { S.phase = "over"; S.endsAt = 0; return G.commit(); } const id = S.order[S.round++]; Object.assign(S, {who: id, opts: S.facts[id].map((text, i) => ({text, lie: i === 2})).sort(() => Math.random() - .5), votes: {}, res: null, phase: "vote"}); G.timer(45); G.commit(); }
  function score() { const S = G.S, r = {}; for (const [v, i] of Object.entries(S.votes)) { if (S.opts[i]?.lie) r[v] = 2; else r[S.who] = (r[S.who] || 0) + 1; } return r; }
  const said = i => Object.entries(G.S.votes).filter(([, v]) => v === i).map(([id]) => esc(G.nm(id)));
  function host() { const S = G.S;
    if (S.phase === "lobby") return G.lobbyHost("Everyone writes two true things about themselves and one lie. Then you go round, and the room votes for the lie. 2 points for spotting it, and 1 to the liar for everyone they fool.");
    if (S.phase === "write") return G.frame("Give everyone a minute. The stranger the truth, the better.", `<h3>Two truths and a lie</h3>${G.dots(Object.keys(S.facts))}<button class="big-cta" data-rg="go" ${Object.keys(S.facts).length ? "" : "disabled"}>Start guessing</button>`, G.board());
    if (S.phase === "vote") return G.frame(`Ask <b>${esc(G.nm(S.who))}</b> to read all three out loud. Ask questions, then everyone votes.`, `<h3>${esc(G.nm(S.who))}</h3><ol class="wbopts">${S.opts.map(o => `<li>${esc(o.text)}</li>`).join("")}</ol>${G.dots(Object.keys(S.votes))}<button class="big-cta" data-rg="go">Show the lie</button>`, G.board());
    if (S.phase === "reveal") return G.frame("Get the story behind the true ones, then go on.", `<h3>The lie: ${esc(S.opts.find(o => o.lie)?.text)}</h3><button class="big-cta" data-rg="next">${S.round >= S.order.length ? "See the final scores" : `Next: ${esc(G.nm(S.order[S.round]))}`}</button>`, G.board(S.res));
    return G.overHost(); }
  function tv() { const S = G.S, list = rev => `<div class="wbword">${esc(G.nm(S.who))}</div><ol class="wbtv ${rev ? "rev" : ""}">${S.opts.map((o, i) => `<li class="${rev && o.lie ? "real" : ""}">${esc(o.text)}${rev ? `<small>${o.lie ? "The lie" : "True"}${said(i).length ? ` · picked by ${said(i).join(", ")}` : ""}</small>` : ""}</li>`).join("")}</ol>`;
    if (S.phase === "lobby") return G.lobbyTV("One", "Lie", "Join on your phone");
    if (S.phase === "write") return G.tvFrame(`<div class="hero"><div class="huge">Two truths, one lie</div><div class="sub">Write them on your phone. Make the true ones hard to believe.</div></div>`, `<div class="subtop"><span></span>${G.clockTV()}<div class="kicker">${G.dots(Object.keys(S.facts))}</div></div>`);
    if (S.phase === "vote") return G.tvFrame(`${list()}<div class="sub center">Which one is the lie?</div>`, G.head(Object.keys(S.votes)));
    if (S.phase === "reveal") return G.tvFrame(list(true), G.head());
    return G.overTV("Hardest to fool"); }
  return {...G.api,
    card(id) { const S = G.S;
      if (S.phase === "lobby") return G.wait("You're in", "One Lie starts soon.");
      if (S.phase === "write") return {t: "three", k: S.k, done: !!S.facts[id], left: G.left()};
      if (S.phase === "vote") return id === S.who ? G.wait("Keep a straight face", "Read your three out loud. Everyone is guessing.") : {t: "choose", k: S.k, h: `Which one is ${G.nm(S.who)}'s lie?`, opts: S.opts.map((o, i) => [String(i), o.text]), done: S.votes[id] != null, left: G.left()};
      return S.phase === "reveal" ? G.ptsCard(id, S.opts[S.votes[id]]?.lie ? "You spotted it" : id === S.who ? "Your secret's out" : S.votes[id] == null ? "Look at the TV" : "Fooled", id === S.who && S.res?.[id] ? `You fooled ${S.res[id]} ${S.res[id] === 1 ? "person" : "people"}. ` : "") : G.wait("Game over", "Look at the TV."); },
    input(id, m) { const S = G.S; if (G.view !== "host" || m.k !== S.k || !G.P(id)) return;
      if (S.phase === "write" && !S.facts[id]) { const f = Array.isArray(m.three) ? m.three.slice(0, 3).map(t => String(t ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80)) : []; if (f.length !== 3 || f.some(t => !t)) return; S.facts[id] = f; return S.players.every(p => S.facts[p.id]) ? go() : G.commit(); }
      if (S.phase === "vote" && id !== S.who && S.votes[id] == null) { if (!Number.isInteger(m.pick) || !S.opts[m.pick]) return; S.votes[id] = m.pick; S.players.every(p => p.id === S.who || S.votes[p.id] != null) ? go() : G.commit(); } }
  };
})();
window.IM = (() => {
  const R = ImpostorRules, TALK_TIME = 60; // time to argue as well as vote
  const G = partyGame({slot: "im", title: "Impostor", data: "impostor.json", fresh: k => ({sec: k?.sec || 30, rounds: k?.rounds || 5, word: {text: "", cat: ""}, odd: null, order: [], step: 0, clues: [], nope: null, votes: {}, res: null}), turn: S => S.phase === "clue" ? {m: {}, ids: [S.order[S.step]], fix: false} : S.phase === "vote" && {m: S.votes, ids: dealt()},
    onTick: () => { const S = G.S; if (S.phase === "clue" && (now() > S.endsAt + 800 || !G.P(S.order[S.step]))) say(""); if (S.phase === "vote" && now() > S.endsAt + 800) go(); },
    phases: {host, tv, act(a, b) { if (a === "start") G.begin(ask); if (a === "skip" && G.S.phase === "clue" && b.dataset.k === G.S.k) say(""); if (a === "go") go(); if (a === "next") G.next(ask); }}});
  const dealt = () => [...new Set(G.S.order)]; // who was in the room when the words went out
  function ask() { const S = G.S, [text, cat] = G.draw(), ids = S.players.map(p => p.id), odd = ids[Math.floor(Math.random() * ids.length)]; Object.assign(S, {word: {text, cat}, odd, order: R.order(ids, Math.random), step: 0, clues: [], nope: null, votes: {}, res: null, phase: "clue"}); G.timer(S.sec); G.commit(); }
  function say(text) { const S = G.S; S.clues.push({id: S.order[S.step], text}); S.nope = null; do S.step++; while (S.step < S.order.length && !G.P(S.order[S.step]));
    if (S.step < S.order.length) G.timer(S.sec); else if (spoiled()) return G.finish({}); else { S.phase = "vote"; G.timer(TALK_TIME); } G.commit(); }
  const spoiled = () => !G.P(G.S.odd) || dealt().filter(G.P).length < 3;
  function go() { const S = G.S; if (S.phase !== "vote") return; spoiled() ? G.finish({}) : G.oddOne(); }
  const wall = rev => { const S = G.S, ids = dealt().filter(G.P); return `<ol class="imwall ${crowd(ids.length)}">${ids.map(id => { const c = S.clues.filter(x => x.id === id), n = Object.values(S.votes).filter(v => v === id).length; return `<li ${S.phase === "clue" && id === S.order[S.step] ? `aria-current="true"` : ""} class="${rev && id === S.odd ? "odd" : ""}"><small>${esc(G.nm(id))}${rev ? ` · ${n} vote${n === 1 ? "" : "s"}` : ""}</small><b>${c.map(x => esc(x.text) || "no clue").join(", ") || "&nbsp;"}</b></li>`; }).join("")}</ol>`; };
  const truth = () => spoiled() ? `Someone left, so this round doesn't count. The word was <b>${esc(G.S.word.text)}</b>.` : `<b>${esc(G.nm(G.S.odd))}</b> was the impostor. The word was <b>${esc(G.S.word.text)}</b>.`;
  function host() { const S = G.S, who = esc(G.nm(S.order[S.step]));
    if (S.phase === "lobby") return G.lobbyHost("Everyone gets the same secret word, except one person who only gets the category. Take turns typing a one-word clue, then vote for the impostor. 2 points for finding them, and they get 1 for everyone they fool. You can play too: nothing secret shows on this screen.");
    if (S.phase === "clue") return G.frame(`Ask <b>${who}</b> for one word. They type it on their phone.`, `<h3>${who}'s clue</h3><p class="note">Category: ${esc(S.word.cat)}</p>${wall()}<button class="ghost-cta" data-rg="skip" data-k="${S.k}">Skip ${who}</button>`, G.board());
    if (S.phase === "vote") return G.frame("Let everyone argue about who sounded unsure. Then they vote on their phones.", `<h3>Who is the impostor?</h3>${wall()}${G.dots(Object.keys(S.votes))}<button class="big-cta" data-rg="go">Show the answer</button>`, G.board());
    if (S.phase === "reveal") return G.frame("Read it out, then go on.", `<h3>${truth()}</h3>${wall(true)}${G.nextBtn()}`, G.board(S.res));
    return G.overHost(); }
  function tv() { const S = G.S;
    if (S.phase === "lobby") return G.lobbyTV("Impos", "tor", "Join on your phone");
    if (S.phase === "clue") return G.tvFrame(`<div class="imnow"><div class="huge">${esc(G.nm(S.order[S.step]))}</div><div class="sub">One word about the secret. Category: <b>${esc(S.word.cat)}</b></div></div>${wall()}`, G.head());
    if (S.phase === "vote") return G.tvFrame(`<div class="imnow"><div class="huge">Who's faking?</div><div class="sub">Talk it over, then vote on your phone</div></div>${wall()}`, G.head(Object.keys(S.votes)));
    if (S.phase === "reveal") return G.tvFrame(`<div class="imnow">${spoiled() ? `<div class="sub">${truth()}</div>` : `<div class="huge">${esc(G.nm(S.odd))}</div><div class="sub">was the impostor. The word was <b>${esc(S.word.text)}</b></div>`}</div>${wall(true)}`, G.head());
    return G.overTV("Hardest to fool"); }
  return {...G.api,
    card(id) { const S = G.S, odd = id === S.odd, inn = S.order.includes(id);
      if (S.phase === "lobby") return G.wait("You're in", "Impostor starts soon.");
      if (S.phase === "over") return G.wait("Game over", "Look at the TV.");
      if (!inn) return G.wait("You're in the next round", "This one had already started.");
      const h = odd ? "You're the impostor" : `The word is ${S.word.text}`;
      if (S.phase === "clue") return id === S.order[S.step] ? {t: "text", k: S.k, h, p: `${S.nope?.id === id ? S.nope.text + " " : ""}${odd ? `The category is ${S.word.cat}. Type one word that sounds like you know the secret.` : "Your turn. Type one word about it, but don't make it easy for the impostor."}`, max: 20, left: G.left()} : G.wait(h, odd ? `The category is ${S.word.cat}. Watch the clues and blend in.` : "Keep it secret. You'll be asked for a one-word clue.");
      if (S.phase === "vote") return {t: "choose", k: S.k, h: "Who is the impostor?", p: odd ? "It's you. Vote for someone else so nobody notices." : `The word is ${S.word.text}.`, opts: dealt().map((a, i) => [String(i), a]).filter(o => o[1] !== id && G.P(o[1])).map(([i, a]) => [i, G.nm(a)]), done: S.votes[id] != null, left: G.left()};
      return spoiled() ? G.wait("No points this time", "Someone left in the middle.") : G.ptsCard(id, odd ? "You were the impostor" : `It was ${G.nm(S.odd)}`); },
    input(id, m) { const S = G.S; if (G.view !== "host" || m.k !== S.k || !G.P(id)) return;
      if (S.phase === "clue" && id === S.order[S.step] && typeof m.text === "string") { const c = R.clue(m.text, S.clues, id === S.odd ? null : S.word.text); if (c.text) return say(c.text); S.nope = {id, text: c.why}; S.k = uid(); return G.commit(); } // a new key puts the box back on their phone
      if (S.phase === "vote" && S.order.includes(id) && S.votes[id] == null) { const a = Number.isInteger(m.pick) && dealt()[m.pick]; if (!a || a === id || !G.P(a)) return; S.votes[id] = a; dealt().filter(G.P).every(x => S.votes[x] != null) ? go() : G.commit(); } }
  };
})();
/* ================= the shell: picks the view, the game, and runs the countdown ================= */
const GAMES = {
  ll: {name: "Loosest Link", mod: () => window.LL, how: "A quiz with a chain of points. Vote someone out each round.", who: "4 to 15 players, or two teams", phones: "One phone, passed around to vote"},
  links: {name: "Missing Links", mod: () => window.GN, how: "Find the words joining the top of a ladder to the bottom.", who: "Two teams", phones: "No phone needed"},
  hive: {name: "Hive Mind", mod: () => window.HIVE, how: "Guess the most popular answers before three strikes.", who: "Two teams", phones: "No phone needed"},
  sub: {name: "Low Air", mod: () => window.SUB, how: "One leaking air tank. Name something in the category to get rid of it before it runs out.", who: "2 to 16 players", phones: "One phone, passed around"}
};
if (window.BP) GAMES.bp = {name: "Ballpark", mod: () => window.BP, how: "A question with a number for an answer. Closest guess wins.", who: "1 to 24 players", phones: "Everyone guesses on their own phone"};
if (window.BB) GAMES.bb = {name: "Big Board", mod: () => window.BB, how: "Six categories, bigger money for harder clues. Buzz in first, then bet it all at the end.", who: "2 to 24 players", phones: "Everyone gets a buzzer on their own phone"};
if (window.HA) GAMES.ha = {name: "Last Laugh", mod: () => window.HA, how: "One silly prompt. Write the funniest answer, then vote for the best.", who: "3 to 24 players", phones: "Everyone writes and votes on their own phone"};
if (window.SK) GAMES.sk = {name: "Odd Sketch", mod: () => window.SK, how: "Everyone draws the same thing, except one person who got something different. Spot them.", who: "3 to 24 players", phones: "Everyone draws on their own phone"};
if (window.WW) GAMES.ww = {name: "Who Would", mod: () => window.WW, how: "Pick the friend most likely to do it. Match the room to score.", who: "3 to 24 players", phones: "Everyone votes on their own phone"};
if (window.PC) GAMES.pc = {name: "Broken Pencil", mod: () => window.PC, how: "Draw it, describe it, draw the description. See what is left at the end.", who: "3 to 24 players", phones: "Everyone draws on their own phone"};
if (window.OL) GAMES.ol = {name: "One Lie", mod: () => window.OL, how: "Two true things about you and one lie. Can the room tell?", who: "3 to 24 players", phones: "Everyone writes on their own phone"};
if (window.IM) GAMES.im = {name: "Impostor", mod: () => window.IM, how: "Everyone knows the secret word except one of you. Give one-word clues and work out who is faking.", who: "3 to 24 players", phones: "Everyone gets their word on their own phone"};
if (window.WB) GAMES.wb = {name: "Word Bluff", mod: () => window.WB, how: "Write a fake meaning for a rare real word. Fool your friends, find the real one.", who: "2 to 24 players", phones: "Everyone writes and votes on their own phone"};
if (window.Phones) { GAMES.ll.phones = "Everyone votes on their own phone"; GAMES.sub.phones = "Everyone answers on their own phone"; GAMES.hive.phones = "Everyone gets a buzzer on their own phone"; }
// A small emblem for each game, drawn in its own colour.
const ART = {
  ll: `<svg viewBox="0 0 160 64"><path d="M64 14H42a18 18 0 0 0 0 36h22M96 14h22a18 18 0 0 1 0 36H96M58 32h44" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/></svg>`,
  links: `<svg viewBox="0 0 160 64">${["L", "I", "N", "K"].map((c, i) => `<rect x="${18 + i * 32}" y="${i % 2 ? 22 : 10}" width="26" height="30" rx="5" fill="currentColor" opacity="${i < 2 ? 1 : .35}"/><text x="${31 + i * 32}" y="${(i % 2 ? 22 : 10) + 22}" text-anchor="middle" font-size="18" font-weight="700" fill="#141415">${i < 2 ? c : ""}</text>`).join("")}</svg>`,
  hive: `<svg viewBox="0 0 160 64">${[[56, 20], [80, 20], [104, 20], [68, 41], [92, 41]].map(([x, y], i) => `<path d="M${x} ${y - 12}l10.4 6v12L${x} ${y + 12}l-10.4-6v-12z" fill="currentColor" opacity="${[1, .55, .3, .75, .45][i]}"/>`).join("")}</svg>`,
  sub: `<svg viewBox="0 0 160 64">${[[60, 46, 9], [84, 30, 6], [100, 16, 4], [72, 18, 3.5], [110, 40, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="3"/>`).join("")}</svg>`,
  bp: `<svg viewBox="0 0 160 64"><path d="M20 40h120" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".5"/><path d="M52 40v-10M104 40v-10M124 40v-10" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".5"/><path d="M84 46V18" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="84" cy="14" r="7" fill="currentColor"/></svg>`,
  bb: `<svg viewBox="0 0 160 64">${[0, 1, 2].flatMap(y => [0, 1, 2, 3, 4].map(x => `<rect x="${28 + x * 22}" y="${6 + y * 18}" width="18" height="14" rx="2" fill="currentColor" opacity="${x === 3 && y === 1 ? 1 : .35}"/>`)).join("")}</svg>`,
  pc: `<svg viewBox="0 0 160 64"><g fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M22 26h44l6 6-8 6 6 6H22zM22 26l-10 9 10 9"/><path d="M88 20h40v18H88l6-6-8-6zM128 20h10v18h-10"/></g><path d="M30 56q8-8 16 0t16 0 16 0" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".5"/></svg>`,
  ol: `<svg viewBox="0 0 160 64">${[0, 1, 2].map(i => `<rect x="30" y="${8 + i * 18}" width="100" height="12" rx="2" fill="currentColor" opacity="${i === 1 ? 1 : .35}"/>`).join("")}<path d="M112 26l10 12M122 26l-10 12" stroke="#101010" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  im: `<svg viewBox="0 0 160 64">${[[44, .4], [80, 1], [116, .4]].map(([x, o]) => `<circle cx="${x}" cy="32" r="${o === 1 ? 22 : 14}" fill="currentColor" opacity="${o}"/>`).join("")}<path d="M60 26h40l-3 10q-9 5-15-3h-4q-6 8-15 3z" fill="#141415"/><circle cx="71" cy="31" r="3" fill="#fff"/><circle cx="89" cy="31" r="3" fill="#fff"/></svg>`,
  ha: `<svg viewBox="0 0 160 64"><circle cx="80" cy="32" r="24" fill="currentColor"/><path d="M68 25q3-4 6 0M86 25q3-4 6 0" fill="none" stroke="#141415" stroke-width="3.5" stroke-linecap="round"/><path d="M66 34h28a14 14 0 0 1-28 0z" fill="#141415"/></svg>`,
  sk: `<svg viewBox="0 0 160 64">${[34, 66, 98].map((x, i) => `<rect x="${x}" y="${i === 2 ? 8 : 14}" width="28" height="36" rx="4" fill="currentColor" opacity="${i === 2 ? 1 : .4}"/><path d="${i === 2 ? `M${x + 7} 32l7-12 7 12z` : `M${x + 7} 32a7 7 0 1 0 14 0a7 7 0 1 0-14 0`}" fill="none" stroke="#141415" stroke-width="3" stroke-linejoin="round"/>`).join("")}</svg>`,
  ww: `<svg viewBox="0 0 160 64">${[[48, .4], [80, 1], [112, .4]].map(([x, o]) => `<g fill="currentColor" opacity="${o}"><circle cx="${x}" cy="24" r="9"/><path d="M${x - 15} 54a15 15 0 0 1 30 0z"/></g>`).join("")}</svg>`,
  wb: `<svg viewBox="0 0 160 64"><path d="M44 16h52a10 10 0 0 1 10 10v12a10 10 0 0 1-10 10H70l-12 10v-10H44a10 10 0 0 1-10-10V26a10 10 0 0 1 10-10z" fill="currentColor"/><path d="M90 26h28a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8h-4v8l-10-8H90" fill="none" stroke="currentColor" stroke-width="3.5" opacity=".55"/><text x="70" y="38" text-anchor="middle" font-size="18" font-weight="700" fill="#141415">?!</text></svg>`
};
window.Hub = (() => {
  const app = $("#app-hub"), LS_PTR = "party-ptr", VIEWS = ["host", "screen", "booth"];
  const url = SITE(); // a copy of this app changes only this link
  // the host's choices travel with ptr too: double points next, forfeits on, music off, and the forfeit being dealt with
  const picks = x => ({x2: !!x?.x2, dares: !!x?.dares, quiet: !!x?.quiet, dare: Array.isArray(x?.dare?.names) ? {k: String(x.dare.k), g: GAMES[x.dare.g] ? x.dare.g : "", names: x.dare.names.map(String), text: String(x.dare.text), on: !!x.dare.on, done: !!x.dare.done} : null});
  let view = "", ptr = {g: null, rev: 0, ...lsGet(LS_PTR), ...picks(lsGet(LS_PTR))}, cur = null, ref = null, ready = false, dbP = null, home = true, bc = null, lastAward;
  try { bc = new BroadcastChannel("party-hub"); } catch {}
  const db = () => dbP ||= (async () => { try { const u = await window.claude?.use?.("user"); return u && await u.isOwner() ? await window.claude.use("db") : null; } catch { return null; } })(); // only the owner has saved data; everyone else plays in their own browser
  function save() { ptr.rev = (ptr.rev || 0) + 1; lsSet(LS_PTR, ptr); try { bc?.postMessage({ptr}); } catch {} ref?.set({...ptr}).catch(e => console.warn(e)); }
  ptr.night &&= NightRules.sane(ptr.night);
  /* the night's leaderboard: it travels with ptr, so the TV gets it the same way it gets the game */
  const night = () => ptr.night || NightRules.blank(0), result = k => GAMES[k].mod().result?.();
  const newNight = () => { ptr.dare = null; ptr.x2 = false; ptr.night = NightRules.next(night(), now(), Object.keys(GAMES).map(k => result(k)?.k).filter(Boolean)); }; // games already finished belong to the last night
  const checkNight = () => { const old = ptr.night; if (!old || NightRules.stale(old, now())) newNight(); if (old && old !== ptr.night) save(); }; // saved, so the TV clears too
  function tally() { const g = game(), r = view === "host" && cur && result(g); if (!r) return; const old = night(), n = NightRules.add(old, g, r, now(), ptr.x2); if (n === old) return;
    const fresh = !old.gs.some(x => x.k === r.k), who = NightRules.losers(r); ptr.night = n; if (fresh) ptr.x2 = false;
    if (fresh ? ptr.dares : ptr.dare?.k === r.k) { if (fresh || String(who) !== String(ptr.dare.names)) ptr.dare = {k: r.k, g, names: who, text: fresh ? newDare() : ptr.dare.text, on: false, done: !who.length}; } // a corrected result can move it to someone else, even after the host has dealt with it
    save(); dareSync(); }
  /* forfeits: the host's screen offers one when a game ends, and the host decides when the TV shows it */
  const strs = v => Array.isArray(v) ? v.filter(x => typeof x === "string" && x) : [], dares = () => { const s = lsGet("gn-dares"); return {list: strs(s?.list), used: strs(s?.used)}; };
  const newDare = () => { const s = dares(), p = pickDare(s.list.length ? s.list : DARES, s.used); lsSet("gn-dares", {...s, used: p.used}); return p.text; };
  const dareDlg = document.createElement("dialog"); dareDlg.id = "daredlg"; dareDlg.setAttribute("aria-labelledby", "dare-h"); document.body.append(dareDlg);
  function dareSync() {
    const d = ptr.dare?.done ? null : ptr.dare, last = d?.names.length > 5 ? "Everyone in last place" : names(d?.names || []);
    if (view === "host") {
      if (!d) { if (dareDlg.open) dareDlg.close(); return; }
      const seen = !!tv(), ask = !d.on && seen, was = document.activeElement?.dataset?.dare; dareDlg.dataset.g = d.g; dareDlg.dataset.tv = seen;
      dareDlg.innerHTML = `<h2 id="dare-h">Forfeit: ${esc(last)}</h2><p class="note">Last in ${GAMES[d.g]?.name || "that game"}. ${d.on ? "It's on the TV." : ask ? "Only you can see this so far." : "No TV window is open, so read it out."}</p><p class="daretext" id="daretext">${esc(d.text)}</p>${ask ? `<button class="big-cta" data-dare="on" aria-describedby="daretext">Show it on the TV</button>` : `<button class="big-cta" data-dare="done" aria-describedby="daretext">Done</button>`}<button class="ghost-cta" data-dare="new" aria-describedby="daretext">Different forfeit</button>${ask ? `<button class="ghost-cta" data-dare="done">Skip it</button>` : ""}`;
      if (!dareDlg.open) dareDlg.showModal(); (was === "new" && dareDlg.querySelector("[data-dare=new]") || dareDlg.querySelector(".big-cta")).focus(); // swapping it must not put the next Enter on "Show it"
    } else if (view === "screen") {
      let e = $("#daretv"); if (!d?.on) return e?.remove(); const s = last, html = `<div class="naward" data-c="${d.g}"><h2>Forfeit</h2><div class="hero"><div class="huge" style="${fit(s, 12, 110)}">${esc(s)}</div><div class="daretext">${esc(d.text)}</div></div></div>`;
      if (!e) { e = document.createElement("div"); e.id = "daretv"; document.body.append(e); if (AU.on) SFX.sting(); } if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; }
    }
  }
  dareDlg.addEventListener("click", e => { const a = e.target.closest("button")?.dataset.dare; if (!a || !ptr.dare) return; ptr.dare = a === "done" ? {...ptr.dare, done: true} : a === "on" ? {...ptr.dare, on: true} : {...ptr.dare, text: newDare()}; save(); dareSync(); });
  dareDlg.addEventListener("cancel", e => { e.preventDefault(); ptr.dare = {...ptr.dare, done: true}; save(); dareSync(); });
  const fit = (s, max, wide) => `font-size:calc(var(--u)*${Math.max(5, Math.min(max, wide / Math.max(9, s.length))).toFixed(1)})`; // a longer name gets smaller type
  function extras() { const {list} = dares();
    return `<section class="extras"><h2 class="pickh">Extras</h2><label class="tog"><input type="checkbox" data-pick="x2" ${ptr.x2 ? "checked" : ""}><span><b>Next game counts double</b><small>Good for the last game. First place gets 6 points, second 4 and third 2. It turns itself off after one game.</small></span></label><label class="tog"><input type="checkbox" data-pick="dares" ${ptr.dares ? "checked" : ""}><span><b>Forfeits</b><small>Last place in each game gets a silly dare. You see it first, then put it on the TV.</small></span></label><details class="adv"><summary>Edit the forfeits</summary><label class="note" for="darelist">One on each line. Clear the box to get the original list back.</label><textarea class="fld" id="darelist" rows="10">${esc((list.length ? list : DARES).join("\n"))}</textarea></details></section>`; }
  /* all sound comes from the TV window. The host only gets a switch for its music */
  function musicBtn() { let b = $("#musicbtn"); if (view !== "host") return; if (!b) { b = document.createElement("button"); b.id = "musicbtn"; b.className = "tbtn"; b.onclick = () => { ptr.quiet = !ptr.quiet; save(); musicBtn(); }; dock(b); } b.textContent = ptr.quiet ? "TV music is off" : "TV music is on"; b.setAttribute("aria-label", ptr.quiet ? "TV music is off. Turn it on" : "TV music is on. Turn it off"); }
  const names = rows => rows.length > 5 ? `${rows.length} players` : rows.map(r => r.n ?? r).join(rows.length > 2 ? ", " : " and "), leaders = t => t.filter(r => r.place === 1 && r.pts);
  const points = n => `${n} point${n === 1 ? "" : "s"}`;
  function nightBoard(max = 24) { // each block is one game's points, in that game's colour
    const t = NightRules.table(night()), show = t.slice(0, max), top = Math.max(1, t[0]?.pts || 0), per = show.length > 10 ? Math.ceil(show.length / 2) : Math.max(5, show.length);
    return `<ol class="nboard ${show.length > 10 ? "two" : ""}" style="--rows:${per};--top:${top}">${show.map(r => `<li class="${r.place === 1 && r.pts ? "lead" : ""}"><span class="npl">${r.place}</span><b>${esc(r.n)}</b><span class="nbar" aria-hidden="true">${r.by.map(([g, p]) => `<i data-c="${esc(g)}" style="--p:${p}"></i>`).join("")}</span><span class="npt">${r.pts}<span class="sr"> point${r.pts === 1 ? "" : "s"}</span></span></li>`).join("")}</ol>${t.length > max ? `<p class="note">and ${t.length - max} more</p>` : ""}`;
  }
  const nightKey = () => `<ul class="nkey">${[...new Set(night().gs.filter(x => !x.off).map(x => x.g))].filter(g => GAMES[g]).map(g => `<li><i data-c="${g}"></i>${GAMES[g].name}</li>`).join("")}</ul>`;
  const RULE = "First place gets 3 points, second 2 and third 1. In team games everyone on the winning side gets 3.";
  const showing = () => { const n = night(); return n.end ? null : NightRules.awards(n)[n.aw - 1] || null; }; // the award on the TV right now
  function nightHost() {
    const n = night(), win = leaders(NightRules.table(n)), aws = NightRules.awards(n), on = showing(), said = on ? `aria-describedby="onair"` : ""; /* focus lands here, so a screen reader hears the award */ if (!n.gs.length) return `<section class="night"><h2 class="pickh" tabindex="-1">Tonight's leaderboard</h2><p class="note">Every game you finish adds to one score for the night, so there's a winner at the end. ${RULE} Players keep their points by using the same name in every game.</p></section>`;
    return `<section class="night"><h2 class="pickh">${n.end && win.length ? `${esc(names(win))} win${win.length > 1 ? "" : "s"} the night` : "Tonight's leaderboard"}</h2><div class="nightgrid"><div>${nightBoard(30)}${n.end && aws.length ? `<h3 class="awh">Awards</h3><ul class="awlist">${aws.map(x => `<li><i data-c="${x.g}"></i><span><b>${x.title}: ${esc(names(x.names))}</b><small>${x.text}</small></span></li>`).join("")}</ul>` : ""}</div><div class="nside"><p class="note">${RULE}</p><div class="nlist">${n.gs.map((x, i) => { const w = x.rows.filter(r => r.p === 3); return `<div class="${x.off ? "off" : ""}"><i data-c="${esc(x.g)}"></i><span><b>${GAMES[x.g]?.name || "A game"}</b><small>${x.off ? "Not counted" : w.length ? `Won by ${w.length > 3 ? `${w.length} players` : esc(names(w))}` : "Nobody scored"}${x.x2 ? ", double points" : ""}</small></span><button class="tbtn" data-night="${i}" aria-label="${x.off ? "Count it" : "Don't count"}, game ${i + 1}, ${GAMES[x.g]?.name || ""}">${x.off ? "Count it" : "Don't count"}</button></div>`; }).join("")}</div>${on ? `<p class="onair" id="onair"><span>On the TV, ${n.aw} of ${aws.length}</span><b>${on.title}: ${esc(names(on.names))}</b>${on.text}</p>` : ""}${n.end ? "" : aws.length > (on ? n.aw : 0) ? `<button class="big-cta" data-night="aw" ${said}>${on ? "Next award" : `Show the ${aws.length === 1 ? "award" : `${aws.length} awards`} on the TV`}</button><button class="ghost-cta" data-night="end" ${win.length ? "" : "disabled"}>Skip to the winner</button>` : `<button class="big-cta" data-night="end" ${said} ${win.length ? "" : "disabled"}>Show the winner on the TV</button>`}${n.end || on ? `<button class="ghost-cta" data-night="open">Back to the scores</button>` : ""}<button class="ghost-cta" data-night="new">Start a new night</button></div></div></section>`;
  }
  function nightTV() {
    const n = night(), t = NightRules.table(n), win = leaders(t); if (!t.length) return "";
    if (n.end && win.length) { const s = names(win); return `<div class="hero nwin"><div class="huge" style="${fit(s, 15, 150)}">${esc(s)}</div><div class="sub">${win.length > 1 ? "share" : "wins"} the night with <b>${points(win[0].pts)}</b>${win.length > 1 ? " each" : ""}</div></div><div class="nrest">${t.filter(r => r.place > 1).slice(0, 4).map(r => `<span><b>${nth(r.place)}</b> ${esc(r.n)}, ${r.pts}</span>`).join("")}</div>`; }
    const a = showing(); if (a) { const s = names(a.names); return `<div class="naward" data-c="${a.g}"><h2>${a.title}</h2><div class="hero"><div class="huge slam" style="${fit(s, 14, 130)}">${esc(s)}</div><div class="sub">${a.text}</div></div></div>`; }
    return `<div class="nhead"><h2 class="huge">Tonight</h2><p class="sub">${ptr.x2 ? "The next game counts double" : "The host is picking the next game"}</p></div>${nightBoard()}${nightKey()}`;
  }
  function nightCard(name) { // what a phone says between games
    const n = night(), r = NightRules.table(n).find(x => NightRules.key(x.n) === NightRules.key(name)); if (!r) return null;
    const mine = x => x?.names.some(y => NightRules.key(y) === NightRules.key(name)), a = showing(), got = n.end ? NightRules.awards(n).filter(mine).map(x => x.title) : [];
    if (mine(a)) return {t: "wait", h: a.title, p: `That's you. ${a.text}.`};
    const won = r.place === 1 && r.pts; if (n.end) return {t: "wait", h: won ? (r.tied ? "You share the night" : "You win the night") : `You came ${r.tied ? "joint " : ""}${nth(r.place)} tonight`, p: `${points(r.pts)} over ${n.gs.filter(x => !x.off).length === 1 ? "one game" : `${n.gs.filter(x => !x.off).length} games`}.${got.length ? ` Your award${got.length > 1 ? "s" : ""}: ${got.join(", ")}.` : ""}`};
    return {t: "wait", h: r.pts ? `You're ${r.tied ? "joint " : ""}${nth(r.place)} tonight` : "No points yet tonight", p: `${r.pts ? points(r.pts) + " so far. " : ""}The host is picking the next game. Keep this page open.`};
  }
  const game = () => view === "host" ? (home ? null : ptr.g) : view === "booth" ? (["ll", "sub"].includes(ptr.g) ? ptr.g : null) : ptr.g;
  function apply() { // put the right game on this window, without a reload so sound and full screen survive
    const g = game(), m = GAMES[g]?.mod() || null;
    if (m !== cur) { FX.stopConfetti(true); cur?.hide(); cur = m; app.innerHTML = ""; m?.show(view); } else m?.render();
    if (!m) draw(); tvJoin(); howSync(); dareSync(); musicBtn();
  }
  const tvJoin = () => window.Phones?.tvJoin(view === "screen" && (!cur || !!cur.lobby?.()));
  const howSync = () => How.show(view, ptr.how, !!tv());
  How.init(x => { if (view !== "host") return; ptr.how = x; save(); howSync(); });
  function go(v) {
    if (v === "home") { if (view === "host") { tally(); home = true; ptr.g = null; ptr.how = null; save(); } return apply(); }
    if (VIEWS.includes(v)) start(v);
  }
  const enter = v => v === "host" && !view && window.newNight ? window.newNight() : start(v);
  function start(v) {
    if (view && v !== view) { try { sessionStorage.setItem("party-view", v); } catch {} location.reload(); return; }
    view = v; try { sessionStorage.setItem("party-view", v); } catch {} try { location.hash = v; } catch {}
    document.title = {host: "Game Night host", screen: "Game Night TV", booth: "Game Night phone"}[v] || "Game Night";
    apply(); connect(); if (v === "host") window.Phones?.start();
  }
  async function connect() {
    const d = await db();
    if (!d) { if (view === "host") checkNight(); ready = true; apply(); return; }
    const doc = d.doc("games/current"); let first = true;
    doc.onSnapshot(s => {
      const r = s.data(), p = r && {g: GAMES[r.g] ? r.g : null, rev: +r.rev || 0, how: r.how && GAMES[r.how.g] ? {g: r.how.g, i: +r.how.i || 0} : null, ...(r.night ? {night: r.night} : {}), ...picks(r)};
      if (view === "host") {
        if (first && s.metadata?.fromCache) return; ref = doc;
        if (first) { first = false; if (p && p.rev >= (ptr.rev || 0)) ptr = p; ptr.night &&= NightRules.sane(ptr.night); checkNight(); ready = true; apply(); }
        else if (p && p.rev > ptr.rev && !s.metadata?.hasPendingWrites) take(p);
      } else if (p && p.rev >= (ptr.rev || 0)) take(p);
    }, e => console.warn(e));
  }
  function take(p) { p = {...p, ...picks(p)}; if (p.night) p.night = NightRules.sane(p.night); const ch = p.g !== ptr.g, nt = p.x2 !== ptr.x2 || JSON.stringify(p.night) !== JSON.stringify(ptr.night); ptr = p; if (ch) return apply(); howSync(); dareSync(); musicBtn(); if (nt && !cur) draw(); }
  const local = p => {
    if (!p || (p.rev || 0) < (ptr.rev || 0)) return; if (view !== "host") return take(p);
    if (p.night && p.rev > ptr.rev) { Object.assign(ptr, picks(p), {night: NightRules.sane(p.night), rev: p.rev}); dareSync(); musicBtn(); if (!cur) draw(); } // a second host window keeps the same scores and choices
  };
  addEventListener("click", () => { if (view === "host") tally(); }, true); // count a finished game before "Play again" clears it
  if (bc) bc.onmessage = e => local(e.data?.ptr);
  addEventListener("storage", e => { if (e.key === LS_PTR) local(lsGet(LS_PTR)); if (e.key === "party-tv" && view === "host" && !cur) tvDot(); });
  /* is a TV window open in this browser, and can it make sound? */
  const tv = () => { const t = lsGet("party-tv"); return t && now() - t.at < 3000 ? t : null; };
  const tvText = () => { const t = tv(); return !t ? ["", "No TV window open on this computer"] : t.sound ? ["ok", "TV window open, sound on"] : ["warn", "TV window open. Click once inside it to turn on sound"]; };
  function tvDot() { const e = $("#tvdot"), [c, t] = tvText(); if (e && e.textContent !== t) { e.className = "chip " + (c === "ok" ? "live" : c); e.innerHTML = `<i></i>${t}`; } }
  // What has been played, so nothing comes round twice until a game has run out.
  const memory = () => { const rows = Object.entries(GAMES).map(([k, g]) => [k, g.name, g.mod().played?.()]).filter(r => r[2]); return `<section class="memory"><h2 class="pickh">Played before</h2>${rows.length ? `<p class="note">These won't come up again until you've been through every one. Starting a game over keeps them.</p><div class="memlist">${rows.map(([k, n, c]) => `<div data-g-row="${k}"><b>${n}</b><span>${c} played</span><button class="tbtn" data-forget="${k}" aria-label="Let ${n} repeat its questions">Allow again</button></div>`).join("")}</div>` : `<p class="note">Nothing yet. Every question you play is remembered here, so your next game night starts fresh.</p>`}</section>`; };
  function draw() {
    if (view === "host") {
      app.innerHTML = `<div class="host home"><div class="hbar"><div class="rd">Game Night<small>Host</small></div><span class="sp"></span><span id="tvdot" class="chip"></span></div>
        <div class="steps"><section class="panel"><h3>1. Set up the TV</h3><p class="note">Connect your TV as an extra display. Open the TV window, drag it onto the TV, click it once for sound, then press <b>F</b> for full screen. All sound comes from that window. If you hear it from this laptop, pick your TV as the speaker in your computer's sound settings.</p><a class="big-cta" href="${url}#screen" target="_blank" rel="noopener">Open TV window</a></section>
        ${window.Phones ? `<section class="panel"><h3>2. Players join <small>for every game that uses phones</small></h3><div class="joinrow">${Phones.qrPanel()}<p class="note">Everyone scans this with their phone camera, or goes to <b>${esc(playShort())}</b> and types <b class="roomcode">${esc(Phones.code())}</b>. The TV shows both. No app, no account.</p></div></section>` : `<section class="panel"><h3>2. Set up your phone <small>for Loosest Link votes and Low Air</small></h3><p class="note">On your own phone, open this same link signed in to the same Claude account and tap <b>Pass-around phone</b>. That one phone goes round the room. Nobody else needs Claude.</p><p class="note"><b>Lock it first.</b> It's signed in as you, so turn on Guided Access (iPhone) or app pinning (Android) before you hand it over.</p></section>`}</div>
        ${night().gs.length ? nightHost() : ""}${extras()}<h2 class="pickh">3. Pick a game</h2><div class="gamelist">${Object.entries(GAMES).map(([k, g]) => { const r = g.mod().resume(), on = !!r; return `<button class="gamecard" data-g="${k}"><span class="glab"><b>${g.name}</b></span><span class="gart" aria-hidden="true"><i></i>${ART[k] || ""}<i></i></span><span class="gbody"><span>${g.how}</span><span class="gtags"><small>${g.who}</small><small>${g.phones}</small></span><em>${on ? "Carry on your game" : "Play"}</em></span></button>`; }).join("")}</div>${night().gs.length ? "" : nightHost()}${memory()}</div>`;
      $("#tvdot").textContent = ""; tvDot();
    } else if (view === "screen") { const end = night().end, a = showing(), fresh = a && a.title !== lastAward; lastAward = a?.title; if (fresh && AU.on) SFX.ding(); if (end && !app.querySelector(".nwin")) { FX.confetti(); if (AU.on) SFX.fanfare(); } else if (!end) FX.stopConfetti(); app.innerHTML = `<div class="scr"><div class="substage ${fresh ? "enter" : ""}">${nightTV() || `<div class="hero"><div class="huge">Game <span class="lit-cyan">Night</span></div>${SEASON.hi ? `<div class="sub">${SEASON.hi}</div>` : ""}<div class="sub">${ptr.x2 ? "The next game counts double" : "The host is picking a game"}</div></div>`}</div>${AU.on ? "" : `<button class="sound-nag">Click anywhere to turn on sound</button>`}</div>`; }
    else if (view === "booth") app.innerHTML = `<div class="booth"><div class="bhead"><b>Game Night</b></div><div class="panel"><h2>${ptr.g ? "No phone needed" : "Ready"}</h2><p class="note">${ptr.g ? "This game is played out loud." : "Keep this page open. It changes by itself when the host starts a game."}</p></div></div>`;
    else if (!view) app.innerHTML = `<div class="land"><div class="land-in"><div class="land-top"><div><div class="mark"><span>Game Night</span></div><div class="word">${["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"][Object.keys(GAMES).length] || "Lots of"} party games, one host, one TV</div><p class="lede">One person hosts from a laptop while everyone watches the TV. What is this screen for?</p></div><div class="tapes" aria-hidden="true">${["sub", window.SK ? "sk" : "links", "ll"].map(k => `<div class="gamecard" data-g="${k}"><span class="glab"><b>${GAMES[k].name}</b></span><span class="gart"><i></i>${ART[k]}<i></i></span></div>`).join("")}</div></div><div class="doors"><button class="door" data-v="host"><h2>I'm the host</h2><p>Run the games from this laptop or iPad.</p></button><button class="door" data-v="screen"><h2>This is the TV</h2><p>Show the games to everyone.</p></button>${window.Phones ? "" : `<button class="door" data-v="booth"><h2>Pass-around phone</h2><p>One phone for the whole room, signed in as the host.</p></button>`}</div><p class="note">If someone shared this link with you and you want to host, keep your host and TV windows in the same browser. Your games stay in it, ${window.Phones ? `and nothing needs an account.</p><p class="note">Players don't use this page. On their phones they go to <b>${esc(playShort())}</b> and type the code shown on the TV.` : "and anything Claude writes uses your own account."}</p></div></div>`;
  }
  app.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (VIEWS.includes(b.dataset.v)) return enter(b.dataset.v);
    if (b.dataset.forget) { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Tap again"; return; } GAMES[b.dataset.forget]?.mod().forget?.(); return draw(); }
    if (b.dataset.night) {
      const a = b.dataset.night, n = night();
      if (a === "new") { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Tap again to clear tonight's scores"; return; } newNight(); }
      else ptr.night = a === "aw" ? {...n, aw: showing() ? n.aw + 1 : 1} : a === "end" || a === "open" ? {...n, end: a === "end", aw: 0} : {...n, end: false, aw: 0, gs: n.gs.map((x, i) => i === +a ? {...x, off: !x.off} : x)};
      save(); draw(); window.Phones?.flush(); return ($(`[data-night="${a}"]`) || $(".nside>button") || $(".night h2")).focus();
    }
    if (b.dataset.g) { if (ptr.night) ptr.night = {...ptr.night, end: false, aw: 0}; home = false; ptr.g = b.dataset.g; ptr.how = null; save(); apply(); }
  });
  app.addEventListener("change", e => { const t = e.target; if (view !== "host") return;
    if (["x2", "dares"].includes(t.dataset.pick)) { ptr[t.dataset.pick] = t.checked; save(); }
    if (t.id === "darelist") { const list = t.value.split("\n").map(x => x.trim().slice(0, 120)).filter(Boolean).slice(0, 200); lsSet("gn-dares", {...dares(), list}); if (!list.length) t.value = DARES.join("\n"); } });
  /* sound: any click or key on the TV unlocks it. The host page never makes any */
  const unlock = () => { if (view !== "screen" || AU.ctx) return; if (audioInit()) { AU.on = true; AU.ctx.resume?.(); SFX.correct(4); cur ? cur.render() : draw(); } };
  addEventListener("click", unlock, true); addEventListener("keydown", e => { if (e.key.toLowerCase() !== "m" && navigator.userActivation?.isActive) unlock(); }, true); // M is the games' own sound switch
  /* full screen on the TV: press F, or the button some games show */
  const fullScreen = () => { const p = document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.(); p?.catch?.(() => toast("Full screen isn't available here. Use the browser's own full-screen mode.")); };
  addEventListener("keydown", e => { if (view === "screen" && e.key.toLowerCase() === "f" && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) fullScreen(); });
  addEventListener("click", e => { if (view === "screen" && e.target.closest("#fs")) fullScreen(); });
  SFX.beep = s => { const f = s <= 3 ? 1320 : 988; tone({f, type: "square", dur: .14, g: .16, wet: .05, filt: {f: 4200}}); tone({f: f / 2, dur: .16, g: .2, wet: 0}); };
  SFX.alarm = () => { for (let i = 0; i < 5; i++) { tone({f: 880, at: i * .5, type: "sawtooth", dur: .25, g: .3, wet: .1, filt: {f: 5200}}); tone({f: 660, at: i * .5 + .25, type: "sawtooth", dur: .25, g: .3, wet: .1, filt: {f: 5200}}); tone({f: 110, at: i * .5, dur: .45, g: .4, wet: 0}); } };
  const Countdown = { key: null, sec: -1, left: 1e9, armed: false,
    step(c, timedOut, beep, alarm) {
      if (c) {
        if (c.key !== this.key) { if (this.armed && this.left < 700 && timedOut) { this.armed = false; alarm(); } Object.assign(this, {key: c.key, sec: -1, armed: true}); }
        const s = Math.ceil(c.left / 1000); this.left = c.left;
        if (s > 10) this.armed = true;
        if (s !== this.sec && s <= 10 && s > 0) { this.armed = true; beep(s); } this.sec = s;
        if (c.left <= 0 && this.armed) { this.armed = false; alarm(); }
      } else { if (this.armed && this.left < 700 && timedOut) alarm(); Object.assign(this, {key: null, sec: -1, left: 1e9, armed: false}); }
    } };
  let beat = 0; const ME = uid(), mine = () => lsGet("party-tv")?.id === ME; // with two TV windows open, one of them does the talking
  setInterval(() => {
    if (now() - beat > 800) { beat = now(); tally(); if (view === "screen") { tvJoin(); const t = tv(); if (!t || t.id === ME || AU.on && !t.sound) lsSet("party-tv", {at: beat, sound: AU.on, id: ME}); } else if (view === "host") { if (!cur) tvDot(); if (dareDlg.open && dareDlg.dataset.tv !== String(!!tv())) dareSync(); } }
    Music.tick(!ptr.quiet && view === "screen" && mine() ? (!cur || (cur.lobby?.() ?? !cur.resume())) && TUNES[SEASON.key] ? SEASON.key : game() || "home" : null); // a season with its own tune plays it until the game starts
    if (!cur || view !== "screen") return;
    Countdown.step(cur.clock(), cur.timedOut(), s => { if (AU.on) SFX.beep(s); }, () => { if (AU.on) SFX.alarm(); });
  }, 100);
  addEventListener("error", e => { try { toast("Problem: " + String(e.message || "unknown").slice(0, 120)); } catch {} });
  addEventListener("hashchange", () => { const h = location.hash.slice(1); if (VIEWS.includes(h) && h !== view) enter(h); });
  return { nightCard, url, go, start, view: () => view, game, mod: () => cur, pick: () => ptr.g, ready: () => ready, db, Countdown, render: () => { cur ? cur.render() : draw(); },
    boot() { if (window.Phones && ON_PLAY) return joinHash() ? Play.start(joinHash()) : Play.enter(location.hash.slice(1)); if (window.Phones && (joinHash() || /^#play/.test(location.hash))) return location.replace(playURL() + (joinHash() ? location.hash : "")); const h = location.hash.slice(1); let s = ""; try { s = sessionStorage.getItem("party-view") || ""; } catch {} const v = h === "vote" ? "booth" : VIEWS.includes(h) ? h : VIEWS.includes(s) ? s : ""; if (v) start(v); else draw(); } };
})();
Hub.boot();
})();
