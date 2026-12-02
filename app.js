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

// Saved games only: text fields are escaped when drawn, everything else must never carry markup.
window.scrub = (v, k) => Array.isArray(v) ? v.map(x => scrub(x, k)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([n, x]) => [n, scrub(x, n)])) : typeof v === "string" && /[<>&"'`]/.test(v) && !/^(name|members|q|a|ans|o|title|unit|tA|tB|text)$/.test(k) ? 0 : v;
window.LOCAL_TEST = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
window.LL = (() => {
"use strict";
/* ================= constants ================= */
const CATS = {pop:["Pop culture",3],sci:["Science",1.6],geo:["Geography",1.6],his:["History",.7],food:["Food & drink",.55],sport:["Sport",.6],words:["Words",.55],nature:["Nature",.6],arts:["Arts & books",.55],tech:["Tech",.5],misc:["Odds & ends",.55]};
const LADDERS = {
  forge:{name:"Classic · 9 links",v:[10,25,50,100,150,250,400,600,1000]},
  quick:{name:"Quick · 6 links",v:[5,10,20,40,80,160]},
  long:{name:"Marathon · 10 links",v:[10,20,30,50,80,130,210,340,550,1000]}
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
    settings: keep?.settings || {roundSec: 150, stepSec: 10, minSec: 60, ladder: "forge", unit: "pts", showQ: true, qShow2: true, doubleRound: true, teams: false, tA: "Team Ice", tB: "Team Blaze", teamRounds: 5, teamVote: true, cats: Object.fromEntries(Object.keys(CATS).map(k => [k, true]))},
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
  for (const k of ["stats", "votes"]) if (!st[k] || typeof st[k] !== "object") st[k] = {};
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
  const e = enabledCats(); const cur = S.q?.id;
  let avail = allQ().filter(q => !used.has(q.id) && e.includes(q.c) && q.id !== cur);
  if (!avail.length) avail = allQ().filter(q => !used.has(q.id) && q.id !== cur);
  if (!avail.length) {
    used.clear(); toast("Every question has now been asked once, so the bank is recycling. Tap Get fresh questions for new ones.", 6000);
    avail = allQ().filter(q => q.id !== cur);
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
  lsSet(LS_HIST, [...used]);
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
    try { const h = await histRef.get(); if (h.exists) (h.data().used || []).forEach(id => used.add(id)); } catch {}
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
  if (me?.out) return w("You're out", "Watch the rest on the TV.");
  if (S.phase !== "vote") return w("Look at the TV", ["final", "finalIntro", "winner"].includes(S.phase) ? "There are no more votes this game." : "Your phone switches to voting by itself.");
  if (!line().some(p => p.id === id)) return w("The other team is voting", "Look at the TV.");
  if (S.cutN) return w("Votes are in", "The host is settling a tie.");
  return {t: "vote", k: ballotKey() + "-" + (S.cutN || 0), team: TM(), opts: line().filter(p => p.id !== id).map(p => [p.id, p.name]), done: !!validBallots()[id]};
}
const phonePick = (id, t) => { if (VIEW() === "host" && S.phase === "lobby" && TM() && (t === "a" || t === "b") && pById(id) && pById(id).team !== t) act("pickTeam", id, t); };
function phoneVote(id, m) {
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
    case "finalMark": return (args[0] ? "Correct" : "Wrong") + " · " + who(S.final?.turn);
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
    default: return ({startGame: "Start game", beginRound: "Start round", toVote: "Open vote", reveal: "Reveal", nextRound: "Next round", beginFinal: "Start head-to-head", newGame: "New game", backToLobby: "Back to setup", skipVote: "Skip the vote", revealNext: "Reveal next link", teamEnd: "End the game", setTeam: "Switch team", setMode: "Change game mode",  swapFirst: "Swap who goes first", toFinalIntro: "Skip to head-to-head", reopenVote: "Back to the vote", reopenRound: "Reopen round", shufflePlayers: "Shuffle seats", delPlayer: "Remove contestant", movePlayer: "Move contestant"})[fn] || fn;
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
    S.players = S.players.filter(p => p.name.trim()).map(p => ({...p, name: p.name.trim(), members: (p.members || "").trim(), out: false, outRound: null}));
    if (S.players.length < 2) return toast("Add at least two contestants.");
    if (TM()) { S.players.forEach((p, i) => { if (p.team !== "a" && p.team !== "b") p.team = i % 2 ? "b" : "a"; }); if (!teamLine("a").length || !teamLine("b").length) return toast("Each team needs at least one player."); }
    dropBallots(S.old); S.old = null; S.round = 1; S.total = 0; S.pots = {a: 0, b: 0}; S.skip = {}; S.need = 1; S.cutN = 0; S.skipped = false; S.stats = {}; S.roundLog = []; S.double = false; S.final = null; S.winner = null; S.gid = uid();
    S.side = TM() ? "a" : null;
    if (!TM() && active().length === 2) S.double = !!S.settings.doubleRound;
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
      if (lastRound()) return A.teamEnd();
      if (S.settings.teamVote) { if (teamLine("a").length >= 2) return openVote("a"); if (teamLine("b").length >= 2) return openVote("b"); }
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
  eliminate(id) { const p = pById(id); if (!p || p.out) return; p.out = true; p.outRound = S.round; S.elim = id; S.cutN = (S.cutN || 0) + 1; S.skipped = false; S.tie = null; S.phase = "reveal"; S.flash = {k: "elim", at: now(), who: id}; },
  reopenVote() { const p = pById(S.elim); if (p) { p.out = false; p.outRound = null; S.cutN = Math.max(0, (S.cutN || 1) - 1); } if (S.skipped) { S.skip[skipKey()] = Math.max(0, (S.skip[skipKey()] || 0) - (S.need || 1)); S.skipped = false; } S.elim = null; if (!S.cutN) S.tally = null; S.phase = "vote"; S.flash = null; },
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
      if (lastRound()) return A.teamEnd();
      S.round++; S.side = "a"; return setupRound();
    }
    const n = active().length;
    if (n <= 1 || (n === 2 && !S.settings.doubleRound)) return A.toFinalIntro();
    S.round++;
    if (n === 2) S.double = true;
    setupRound();
  },
  teamEnd() {
    if (!TM() || ["lobby", "finalIntro", "final", "winner"].includes(S.phase)) return;
    if (S.phase === "round") A.finishRound("manual");
    if (S.phase === "vote" || S.phase === "reveal") S.elim = null;
    const {a, b} = S.pots;
    if (a === b) return A.toFinalIntro();
    const w = a > b ? "ta" : "tb";
    S.total = Math.max(a, b); S.winner = w; S.phase = "winner"; S.q = null; S.timer = {running: false, endsAt: 0, left: 0}; S.flash = {k: "win", at: now(), who: w}; recordWin(w);
  },
  toFinalIntro() {
    if (TM()) {
      const first = S.pots.a >= S.pots.b ? "ta" : "tb", second = first === "ta" ? "tb" : "ta";
      if (S.phase === "round") A.finishRound("manual");
      S.final = {p: [first, second], m: {[first]: [], [second]: []}, turn: first, sd: false};
      S.total = Math.max(S.pots.a, S.pots.b); S.side = null; S.phase = "finalIntro"; S.flash = null; S.q = null; S.timer = {running: false, endsAt: 0, left: 0};
      return;
    }
    const ids = active().map(p => p.id);
    if (ids.length < 2) return toast("You need two players left for a head-to-head. Bring someone back from the Fix panel.");
    const r = ranked(S.round, ids); const first = r.any && ids.includes(r.strong) ? r.strong : ids[0];
    const second = ids.find(id => id !== first);
    if (ids.length > 2) ids.filter(id => id !== first && id !== second).forEach(id => { const p = pById(id); p.out = true; p.outRound = S.round; });
    S.final = {p: [first, second], m: {[first]: [], [second]: []}, turn: first, sd: false};
    S.double = false; S.phase = "finalIntro"; S.flash = null; S.q = null; S.timer = {running: false, endsAt: 0, left: 0};
  },
  swapFirst() { const f = S.final; f.p.reverse(); f.turn = f.p[0]; },
  beginFinal() { if (S.phase !== "finalIntro") return; S.phase = "final"; S.q = draw(); },
  finalMark(ok) {
    if (S.phase !== "final") return;
    const f = S.final, [a, b] = f.p, who = f.turn, qa = S.q;
    f.m[who].push(!!ok); flash(ok ? "correct" : "wrong", {who, ans: qa?.a, q: qa?.q});
    const ca = f.m[a].filter(Boolean).length, cb = f.m[b].filter(Boolean).length, na = f.m[a].length, nb = f.m[b].length;
    let win = null;
    if (!f.sd) {
      if (ca > cb + (FINAL_Q - nb)) win = a; else if (cb > ca + (FINAL_Q - na)) win = b;
      else if (na === FINAL_Q && nb === FINAL_Q && ca === cb) { f.sd = true; toast("All square after five each. Sudden death"); }
    } else if (na === nb && ca !== cb) win = ca > cb ? a : b;
    if (win) { S.winner = win; S.phase = "winner"; S.q = null; S.flash = {k: "win", at: now(), who: win}; recordWin(win); return; }
    f.turn = who === a ? b : a; S.q = draw(); S.qHold = S.q.id;
  },
  newGame(keepPlayers) { const k = freshState(S); if (!keepPlayers) { k.players = []; k.series = {games: 0, p: {}}; } k.rev = S.rev; S = k; },
  resetSeries() { S.series = {games: 0, p: {}}; },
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
  revive(id) { const p = pById(id); if (!p) return; p.out = false; p.outRound = null; if (S.round) stat(S.round, id); if (S.elim === id && S.phase === "reveal") { S.cutN = Math.max(0, (S.cutN || 0) - 1); if (!S.cutN) S.tally = null; S.elim = null; S.phase = "vote"; } },
  remove(id) { const p = pById(id); if (!p || p.out) return; if (TM() ? teamLine(p.team).length <= 1 : active().length <= 2) return toast(TM() ? "Each team needs at least one player." : "Two players must stay in for the head-to-head."); p.out = true; p.outRound = S.round; if (S.turn === id) nextTurn();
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
  declareWinner(id) { if (!pById(id) && !isTeamId(id)) return; if (S.phase === "winner" && S.winner) unrecordWin(S.winner); if (TM() && isTeamId(id)) S.total = S.pots[id[1]] || S.total; S.winner = id; S.phase = "winner"; S.q = null; S.flash = {k: "win", at: now(), who: id}; recordWin(id); }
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

const LOGO = `<svg viewBox="0 0 150 80" aria-hidden="true"><path d="M62 16H38a24 24 0 0 0 0 48h24M88 16h24a24 24 0 0 1 0 48H88M56 40h38" fill="none" stroke="#ededed" stroke-width="11" stroke-linecap="round"/></svg>`;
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
    const msg = {lobby: "The game hasn't started yet.", intro: "A round is about to start.", round: "A round is being played right now.", roundEnd: "The round just ended. Voting opens in a moment.", reveal: "The votes are in. Watch the big screen", finalIntro: "It's the head-to-head now, so there are no more votes this game.", final: "It's the head-to-head now, so there are no more votes this game.", winner: "Game over"}[S.phase] || "";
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
  const who = esc(pName(S.phase === "final" ? S.final?.turn : S.turn)), team = TM() && S.side ? esc(teamName(S.side)) : "";
  const t = {
    lobby: "Type each player's name, one per row, then click <b>Start the game</b> at the bottom of the list.",
    intro: `Tell everyone <b>${who}</b> answers first${team ? ` for ${team}` : ""}. When they're ready, click <b>Start the clock</b>.`,
    round: !S.timer.running ? "The clock is paused. Click the clock at the top to carry on." : S.chain ? `If ${who} says "Bank", click <b>Bank</b> first. Then read the question out loud and click <b>Correct</b> or <b>Wrong</b>.` : `Read the question out loud to <b>${who}</b>, then click <b>Correct</b> or <b>Wrong</b>.`,
    roundEnd: "Read out what was banked, then click the blue button.",
    vote: S.tie ? "It's a tie. Ask the strongest player who should go, then click that name." : `${team ? `Ask ${team}` : "Ask everyone"} to vote on ${window.Phones ? "their phones" : "the pass-around phone"}, or click <b>+</b> for each vote you hear. Then click <b>Reveal</b>.`,
    reveal: S.skipped ? "Nobody leaves this time. Click the blue button to carry on." : `Say goodbye to <b>${esc(pName(S.elim))}</b>, then click the blue button.`,
    finalIntro: "Choose who goes first, then click <b>Start the head-to-head</b>.",
    final: `Read the question out loud to <b>${who}</b>, then click <b>Correct</b> or <b>Wrong</b>.`,
    winner: `<b>${esc(pName(S.winner))}</b> won. Play again, or click <b>All games</b> to switch.`
  }[S.phase] || "";
  return `<div class="nowbar" role="status"><span>Do this now</span><p>${t}</p></div>`;
}
function hostBar() {
  const t = timeLeft();
  const inRound = S.phase === "round";
  const last = undo[undo.length - 1];
  return `<div class="hbar">
    <div class="rd">${S.phase === "final" || S.phase === "finalIntro" ? "Head to head" : S.phase === "winner" ? "Game over" : "Round " + S.round + (TM() && S.settings.teamRounds ? " of " + S.settings.teamRounds : "")}<small>${TM() && S.side ? `<span class="tname-${S.side}">${esc(teamName(S.side))}</span> · ${line().length} in line` : S.double ? "Double round · links ×2" : active().length + " still in"}</small></div>
    ${inRound ? `<button class="clock ${S.timer.running ? "run" : ""}" id="hclock" data-act="toggleClock" aria-label="Start or pause the clock"><span class="ledwin"><b class="led" id="htime">${mmss(t)}</b></span><span class="st">${S.timer.running ? "Running<br><span class='kbd'>space</span>" : "Paused<br>tap to go"}</span></button>` : ""}
    <div class="stat"><small>Round bank</small><b class="num">${esc(fmt(S.rb))}</b></div>
    ${TM() ? ["a", "b"].map(t => `<div class="stat"><small class="tname-${t}">${esc(teamName(t))}</small><b class="num">${esc(fmt(S.pots[t]))}</b></div>`).join("") : `<div class="stat"><small>Pot</small><b class="num">${esc(fmt(S.total))}</b></div>`}
    <span class="sp"></span><button class="tbtn" data-go="home">All games</button>${syncChip()}<a class="tbtn" href="${Hub.url}#screen" target="_blank" rel="noopener" style="text-decoration:none">Open TV window ↗</a>
    <button class="tbtn" data-act="undo" ${last ? "" : "disabled"}>Undo${last ? `<small>${esc(last.l)}</small>` : ""}</button>
    <button class="tbtn fix" data-act="fix">Fix</button>
    ${inRound ? `<button class="tbtn danger" data-confirm="endRound">End round</button>` : ""}
    <button class="tbtn danger" data-confirm="toLobby">Setup</button>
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
  return `<div class="who"><span class="lbl">${label}</span><span class="nm lit-cyan">${esc(pName(S.phase === "final" ? S.final.turn : S.turn))}</span></div>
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
  if (["round", "intro", "final", "finalIntro"].includes(S.phase) && turnIds.length) h += `<section><h4>Who's answering</h4><div class="frow">${turnIds.map(id => `<button class="pick ${id === curTurn ? "on" : ""}" data-fix="setTurn" data-id="${esc(id)}">${esc(pName(id))}</button>`).join("")}</div></section>`;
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
  if (TM() && ["intro", "round", "roundEnd", "vote", "reveal"].includes(S.phase)) jumps.push(`<button class="pick" data-confirm="teamEnd">End the game now (bigger pot wins)</button>`);
  else if (["intro", "roundEnd", "vote", "reveal"].includes(S.phase) && active().length >= 2) jumps.push(`<button class="pick" data-confirm="toFinalIntro">Skip to head-to-head</button>`);
  if (jumps.length) h += `<section><h4>Jump</h4><div class="frow">${jumps.join("")}</div></section>`;
  return h + `</div></div>`;
}

function teamNext() {
  // What the big button does next in team mode, from roundEnd or reveal.
  const tn = t => esc(teamName(t));
  if (S.phase === "roundEnd" && S.side === "a") return `Hand over to ${tn("b")}`;
  if (S.phase === "reveal" && S.side === "a" && S.settings.teamVote && teamLine("b").length >= 2) return `Open ${tn("b")}'s vote`;
  if (lastRound()) return "See who won";
  if (S.phase === "roundEnd" && S.settings.teamVote) { if (teamLine("a").length >= 2) return `Open ${tn("a")}'s vote`; if (teamLine("b").length >= 2) return `Open ${tn("b")}'s vote`; }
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
        <button class="big-cta" data-act="toVote">${TM() ? teamNext() : S.double || active().length <= 2 ? "On to the head-to-head" : "Open the vote"}</button>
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
        ${S.cutN ? "" : `<button class="ghost-cta" data-confirm="skipVote">Skip this vote: nobody leaves, next round's vote cuts ${nextCuts(S.need || 1)}</button>`}</div><div style="display:grid;gap:14px;align-content:start">${tie}${booth}<div class="panel"><h3>Round stats</h3>${playerTable(S.round)}</div></div></div>`; break;
    }
    case "reveal": {
      const n = active().length;
      const more = !S.skipped && (S.cutN || 0) < (S.need || 1);
      if (more) { h = hostBar() + `<div class="hgrid"><div class="panel"><h3>${esc(pName(S.elim))} is out</h3><p class="note">That's ${S.cutN} of ${S.need} for this vote.</p>
        <button class="big-cta" data-act="revealNext">Reveal the next link out</button>
        <button class="ghost-cta" data-act="reopenVote">Wrong person? Go back to the vote</button></div>
        <div class="panel"><h3>Votes</h3>${line().concat(S.players.filter(p => p.out && p.outRound === S.round && (!TM() || p.team === S.side))).map(p => `<div class="vote-row"><div class="vn">${esc(p.name)}${p.out ? " (out)" : ""}</div><span class="ledwin" style="font-size:34px"><b class="led">${(S.tally || {})[p.id] || 0}</b></span></div>`).join("")}</div></div>`; break; }
      h = hostBar() + `<div class="hgrid"><div class="panel"><h3>${S.skipped ? `Vote skipped. Nobody leaves${TM() ? " " + esc(teamName(S.side)) : ""}` : esc(pName(S.elim)) + " is out"}</h3>${S.skipped ? `<p class="note">Next round's vote${TM() ? ` for ${esc(teamName(S.side))}` : ""} will cut ${(S.skip?.[skipKey()] || 0) + 1} links (as long as enough players are left).</p>` : ""}
        ${TM() ? `<p class="note">${esc(teamName(S.side))} has ${line().length} left.</p><button class="big-cta" data-act="nextRound">${teamNext()}</button>` : `<p class="note">${n > 2 ? `${n} players left. Next round is ${mmss(roundSec(S.round + 1) * 1000)}.` : n === 2 ? (S.settings.doubleRound ? "Two left. Next is the double round, then the head-to-head." : "Two left. On to the head-to-head.") : ""}</p>
        <button class="big-cta" data-act="nextRound">${n === 2 && !S.settings.doubleRound ? "Set up the head-to-head" : n === 2 ? "Set up the double round" : "Set up round " + (S.round + 1)}</button>`}
        <button class="ghost-cta" data-act="reopenVote">${S.skipped ? "Changed your mind? Go back to the vote" : "Wrong person? Go back to the vote"}</button></div>
        <div class="panel"><h3>Votes</h3>${line().concat(S.players.filter(p => p.id === S.elim)).map(p => `<div class="vote-row"><div class="vn">${esc(p.name)}</div><span class="ledwin" style="font-size:34px"><b class="led">${(S.tally || S.votes)[p.id] || 0}</b></span></div>`).join("")}</div></div>`; break;
    }
    case "finalIntro": {
      const fz = S.final;
      h = hostBar() + `<div class="hgrid"><div class="panel"><h3>Head to head</h3>
        <p class="note">${FINAL_Q} questions each, taking turns. Most right wins the pot of <b class="lit-gold">${esc(fmt(S.total))}</b>. If it's level after ${FINAL_Q} each, it goes to sudden death in pairs.</p>
        <p class="note">${TM() ? `Both teams finished on ${esc(fmt(S.total))}, so this decides it. Each team can confer before answering. The team named first answers first.` : "Who answers first? The strongest player from the last round goes first by default."}</p>
        <div class="choice">${fz.p.map((id, i) => `<button class="${i === 0 ? "on" : ""}" ${i === 0 ? "" : 'data-act="swapFirst"'}>${esc(pName(id))}${i === 0 ? " goes first" : ""}</button>`).join("")}</div>
        <button class="big-cta" data-act="beginFinal">Start the head-to-head</button></div></div>`; break;
    }
    case "final": {
      const fz = S.final;
      const board = fz.p.map(id => `<div class="vote-row"><div class="vn">${esc(pName(id))}</div><div class="marks">${Array.from({length: Math.max(FINAL_Q, fz.m[id].length)}, (_, i) => { const v = fz.m[id][i]; return `<span class="mk ${v === true ? "y" : v === false ? "n" : ""}">${v === true ? "✓" : v === false ? "✗" : ""}</span>`; }).join("")}</div></div>`).join("");
      h = hostBar() + `<div class="hgrid"><div class="panel">${qBlock(fz.sd ? "Sudden death for" : "Question for")}
        <div class="pad"><button class="key ok" data-final="1">Correct<small>C</small></button><button class="key no" data-final="0">Wrong<small>X</small></button></div></div>
        <div class="panel"><h3>Score${fz.sd ? " · Sudden death" : ""}</h3>${board}<p class="note">Pot: <b class="lit-gold">${esc(fmt(S.total))}</b></p></div></div>`; break;
    }
    case "winner":
      h = hostBar() + `<div class="hgrid"><div class="panel"><h3>${esc(pName(S.winner))} wins ${esc(fmt(S.total))}</h3>${TM() ? `<p class="note">Final pots: ${["a", "b"].map(t => `${esc(teamName(t))} <b class="lit-gold">${esc(fmt(S.pots[t]))}</b>`).join(" · ")}</p>` : ""}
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
  return `<div class="hbar"><div class="rd">Loosest Link<small>Setup</small></div><span class="sp"></span><button class="tbtn" data-go="home">All games</button>${syncChip()}<a class="tbtn" href="${Hub.url}#screen" target="_blank" rel="noopener" style="text-decoration:none">Open TV window ↗</a><button class="tbtn" data-act="undo" ${undo.length ? "" : "disabled"}>Undo${undo.length ? `<small>${esc(undo[undo.length - 1].l)}</small>` : ""}</button></div>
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
      ${tm ? `<div class="setg"><label>Rounds (each team plays once per round)<select class="fld" id="s-teamRounds" data-s="teamRounds">${[2, 3, 4, 5, 6, 8, 10, 0].map(v => `<option value="${v}" ${st.teamRounds == v ? "selected" : ""}>${v || "No limit, I'll end it"}</option>`).join("")}</select></label></div>
      <label class="tog"><input type="checkbox" id="s-teamVote" data-s="teamVote" ${st.teamVote ? "checked" : ""}> After each round, each team votes off its own weakest link (a team never drops below one player)</label>
      <p class="note">The team with the bigger pot after the last round wins. A tie goes to a ${FINAL_Q}-question head-to-head between the teams.</p>` : `<label class="tog"><input type="checkbox" id="s-doubleRound" data-s="doubleRound" ${st.doubleRound ? "checked" : ""}> Final two play a double-value round before the head-to-head</label>`}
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
  return `<div class="pods">${list.map((p, i) => `<div class="pod ${TM() && p.team ? "tm-" + p.team : ""} ${p.id === curId && !p.out ? "cur" : ""} ${p.out && p.id !== o.hit ? "out" : ""} ${p.id === o.hit ? "hit" : ""}" style="animation-delay:${o.tally ? i * 280 : i * 80}ms">
    ${o.tally ? `<span class="ledwin tal"><b class="led">${(S.tally || S.votes)[p.id] || 0}</b></span>` : ""}
    <div class="plate"><span style="font-size:calc(var(--u)*${Math.max(1.5, Math.min(2.6, 2.6 * 11 / Math.max(11, p.name.length))).toFixed(2)})">${esc(p.name)}</span></div><div class="base"></div></div>`).join("")}</div>`;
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
        <div class="sub">${ps.length && TM() ? `<b class="tname-a">${esc(teamName("a"))}</b> vs <b class="tname-b">${esc(teamName("b"))}</b>. Each team builds its own chain. Bigger pot wins.` : ps.length ? `<b>${ps.length} contestants</b> in tonight's line. Answer in a row to build the chain. Bank before it snaps.` : "Waiting for the host to set up the line."}</div>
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
      const nmSize = Math.min(8, 8 * 9 / Math.max(9, (p?.name || "").length)).toFixed(2);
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
        <div class="sub">${TM() ? `${esc(teamName(S.side))}, vote on the phone for the teammate you want out.` : "Vote on the phone for the player you want out of the chain."} <b>No conferring.</b></div>
        ${S.ballotsIn ? `<div class="votesin">${line().map((p, i) => `<i class="${i < S.ballotsIn ? "on" : ""}"></i>`).join("")}<span>${S.ballotsIn} of ${line().length} votes in</span></div>` : ""}
      </div></div>${podsHTML(null, {list: line()})}</div>`; break;
    case "reveal": {
      const ps = S.players.filter(p => (!p.out || p.id === S.elim) && p.name.trim() && (!TM() || p.team === S.side));
      if (S.skipped) { body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        <div class="kicker">No one leaves${TM() ? " " + esc(teamName(S.side)) : ""}</div>
        <div class="huge slam"><span class="lit-ice">Vote</span> <span class="lit-gold">skipped</span></div>
        <div class="sub">The chain holds for now. ${(n => `Next round's vote cuts <b>${n}</b> link${n === 1 ? "" : "s"}.`)(nextCuts(S.skip?.[skipKey()] || 0))}</div>
      </div></div>${podsHTML(null, {list: line()})}</div>`; break; }
      body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        <div class="kicker">${(S.cutN || 1) > 1 ? "And the next link to go" : "The chain breaks at"}</div>
        <svg class="openlink" viewBox="0 0 180 90" aria-hidden="true"><path d="M86 16H42a29 29 0 0 0 0 58h44" fill="none" stroke="#a9adb5" stroke-width="13" stroke-linecap="round"/><path class="half" d="M94 16h30a29 29 0 0 1 0 58H94" fill="none" stroke="#ededed" stroke-width="13" stroke-linecap="round"/></svg><div class="huge lit-red slam late">${esc(pName(S.elim))}</div>
        <div class="sub">${TM() ? `Leave ${esc(teamName(S.side))}. ${line().length} remain on the team.` : `Leave the line. ${active().length} remain.`}</div>
      </div></div>${podsHTML(null, {list: ps, tally: !!S.settings.showTally, hit: S.elim})}</div>`; break;
    }
    case "finalIntro": {
      const [a, b] = S.final.p;
      body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        <div class="kicker">${TM() ? `Dead level on ${esc(fmt(S.total))} each · tie-break` : `Playing for ${esc(fmt(S.total))}`}</div>
        <div class="huge slam"><span class="lit-ice">Head to</span> <span class="lit-cyan">head</span></div>
        <div class="versus"><div class="huge lit-ice">${esc(pName(a))}</div><em>vs</em><div class="huge lit-ice">${esc(pName(b))}</div></div>
        <div class="sub">${FINAL_Q} questions each${TM() ? ", teams can confer" : ""}. Most right ${TM() ? "wins the game" : "takes the pot"}. Level after ${FINAL_Q}? <b>Sudden death.</b></div>
      </div></div></div>`; break;
    }
    case "final": {
      const fz = S.final; const marks = JSON.stringify(fz.m);
      const prevM = lastMarks ? JSON.parse(lastMarks) : null; lastMarks = marks;
      const rows = fz.p.map(id => `<div class="row ${id === fz.turn ? "cur" : ""}"><div class="n ${id === fz.turn ? "lit-cyan" : "lit-ice"}">${esc(pName(id))}</div><div class="lamps">${Array.from({length: Math.max(FINAL_Q, fz.m[id].length + (fz.sd ? 1 : 0))}, (_, i) => { const v = fz.m[id][i]; const isNewLamp = prevM && v !== undefined && (prevM[id] || []).length === i; return `<span class="lamp ${v === true ? "y" : v === false ? "n" : ""} ${isNewLamp ? "new" : ""}">${v === true ? "✓" : v === false ? "✕" : ""}</span>`; }).join("")}</div></div>`).join("");
      body = `<div class="stage full"><div class="main">
        <div class="topline"><div class="rtag"><small>${fz.sd ? "Sudden death" : "Head to head"}</small><b class="lit-ice">For <span class="lit-gold">${esc(fmt(S.total))}</span></b></div></div>
        <div class="h2h">${rows}</div>
        ${qbarHTML(S.q, pName(fz.turn) + " · " + (CATS[S.q?.c]?.[0] || ""), qChanged || hold.revealed, hold.held)}
      </div></div>`;
      if (fresh) { overlay = flashHTML(f); shake = isNew && f.k === "wrong"; }
      break;
    }
    case "winner":
      body = `<div class="stage full"><div class="main" style="grid-template-rows:1fr"><div class="hero">
        <div class="kicker">${TM() ? "The winning team" : "Unbroken"}</div>
        <div class="huge lit-gold slam" style="font-size:calc(var(--u)*${Math.min(14, 14 * 9 / Math.max(9, pName(S.winner).length)).toFixed(2)})">${esc(pName(S.winner))}</div>
        <div class="sub">${TM() ? `win with <b>${esc(fmt(S.total))}</b>${S.pots.a !== S.pots.b ? ` to <b>${esc(fmt(Math.min(S.pots.a, S.pots.b)))}</b>` : " after a tie-break"}.` : `takes the pot of <b>${esc(fmt(S.total))}</b>.`}${S.series?.games > 1 ? ` That's <b>${S.series.p?.[S.winner]?.w || 1}</b> win${(S.series.p?.[S.winner]?.w || 1) === 1 ? "" : "s"} tonight after ${S.series.games} games.` : ""}</div>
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
    const c = centerOf($(".rk.forge")) || centerOf($(".lamp.new")); if (c) FX.burst(c.x, c.y, {n: 46, colors: ["#ffffff", "#b9bec8", "#86a8ff", "#2b62f0"], speed: 7, spread: c.w / 2});
  } else if (f.k === "wrong" || f.k === "pass") {
    document.querySelectorAll(".rk.snap").forEach(g => { const c = centerOf(g); if (c) FX.burst(c.x, c.y, {n: 14, colors: ["#ee5d61", "#ff8a9b", "#b9bec8"], speed: 5, spread: c.w / 2, grav: .35, shard: true}); });
    const lamp = centerOf($(".lamp.new")); if (lamp) FX.burst(lamp.x, lamp.y, {n: 26, colors: ["#ee5d61", "#ff8a9b"], speed: 6});
  } else if (f.k === "bank") {
    const v = centerOf($("#bankbox"));
    document.querySelectorAll(".rk.sink").forEach((g, i) => { const c = centerOf(g); if (c && v) FX.stream(c.x, c.y, v.x, v.y, {n: 10, delay: i * 40, colors: ["#e0b454", "#fff1b8", "#ffffff"]}); });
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
    const cols = ["#ffffff", "#b9bec8", "#86a8ff", "#2b62f0", "#e0b454"];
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
      else { cx.globalCompositeOperation = "lighter"; cx.fillStyle = p.col; cx.shadowColor = p.col; cx.shadowBlur = 12 * dpr; cx.beginPath(); cx.arc(0, 0, p.s, 0, Math.PI * 2); cx.fill(); }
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
    stopConfetti() { confettiOn = false; },
    get count() { return parts.length; }
  };
})();

/* ---------- screen controls ---------- */
document.addEventListener("click", e => {
  if (VIEW() !== "screen") return;
  const b = e.target.closest("button");
  if (b?.id === "fs") { const el = document.documentElement; const p = document.fullscreenElement ? document.exitFullscreen?.() : el.requestFullscreen?.(); p?.catch?.(() => toast("Full screen isn't available here. Use the browser's own full-screen mode.")); return; }
  if (b?.id === "sfx") { if (AU.on) { AU.on = false; render(); } else soundOn(); return; }
  if (!AU.on && (!b || b.id === "sfx2")) soundOn();
});
function soundOn() { if (!audioInit()) return toast("This browser can't play sound."); AU.on = true; AU.ctx.resume?.(); SFX.correct(4); render(); }
document.addEventListener("keydown", e => { if (VIEW() !== "screen") return; const k = e.key.toLowerCase(); if (k === "f") $("#fs")?.click(); if (k === "m") $("#sfx")?.click(); });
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
  if (v === "host") { const h = lsGet(LS_HIST); if (Array.isArray(h)) h.forEach(id => used.add(id)); const g = lsGet(LS_GEN); if (Array.isArray(g)) mergeGenerated(g); }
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
  seats: phoneSeats, lobby: () => S.phase === "lobby", addSeat: phoneAdd, card: phoneCard, input: phoneVote, pickTeam: phonePick,
  show(v) { curView = v; lastPhase = null; fixOpen = false; boot(); },
  hide() { if (curView === "host" && S.phase === "round" && S.timer.running) act("toggleClock"); curView = ""; app.innerHTML = ""; FX.stopConfetti(); },
  render,
  clock: () => S.phase === "round" && S.timer.running ? {key: "ll" + S.round + S.side, left: timeLeft()} : null,
  timedOut: () => S.phase === "roundEnd" && S.endReason === "time",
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
    const cols = ["#ffffff", "#b9bec8", "#86a8ff", "#2b62f0", "#e0b454"];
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
      else { cx.globalCompositeOperation = "lighter"; cx.fillStyle = p.col; cx.shadowColor = p.col; cx.shadowBlur = 12 * dpr; cx.beginPath(); cx.arc(0, 0, p.s, 0, Math.PI * 2); cx.fill(); }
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
    stopConfetti() { confettiOn = false; },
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
  if (b?.id === "fs") { const el = document.documentElement; const p = document.fullscreenElement ? document.exitFullscreen?.() : el.requestFullscreen?.(); p?.catch?.(() => toast("Full screen isn't available here. Use the browser's own full-screen mode.")); return; }
  if (b?.id === "sfx") { if (AU.on) { AU.on = false; render(); } else soundOn(); return; }
  if (!AU.on && (!b || b.id === "sfx2")) soundOn();
});
function soundOn() { if (!audioInit()) return toast("This browser can't play sound."); AU.on = true; AU.ctx.resume?.(); SFX.correct(4); render(); }
document.addEventListener("keydown", e => { if (VIEW() !== "screen") return; const k = e.key.toLowerCase(); if (k === "f") $("#fs")?.click(); if (k === "m") $("#sfx")?.click(); });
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
  let av = list.filter(x => !used.has(x.id) && x.id !== cur);
  if (!av.length) { list.forEach(x => used.delete(x.id)); av = list.filter(x => x.id !== cur); if (av.length) toast("You've played all of these, so they'll start repeating. Ask Claude for more in setup.", 5000); }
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
function saveUsed() { lsSet(LS_USED, [...used]); if (!usedRef) return; clearTimeout(usedT); usedT = setTimeout(() => usedRef.set({ids: [...used].slice(-5000)}).catch(console.warn), 1500); }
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
    try { const u = await usedRef.get(); if (u.exists) (u.data().ids || []).forEach(id => used.add(id)); } catch {}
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
    default: return ({startLinks: "Start Missing Links", startHive: "Start Hive Mind", nextLadder: "Next ladder", nextBoard: "Next board", stealFail: "Steal failed", faceMiss: "Face-off miss", finish: "End game", toLobby: "Back to setup", extraRound: "Tie-breaker", adjBank: "Bank change", adjStrikes: "Strikes change", setPlaying: "Playing team change", skipPuzzle: "Skip puzzle"})[fn] || fn;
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
  Object.assign(S.H, {board: {id: b.id, q: b.q, a}, shown: a.map(() => false), strikes: 0, bank: 0, playing: null, sub: "faceoff", stealer: null, result: null});
  return true;
}
function award(t, how) { const H = S.H; team(t).score += H.bank; H.result = {team: t, pts: H.bank, how}; H.sub = "award"; S.flash = {k: "award", at: now(), team: t, pts: H.bank, how}; }

const A = {
  startLinks() { S.recorded = false; S.game = "links"; S.phase = "links"; S.teams.forEach(t => t.score = 0); S.winner = null; S.H = null; S.L = {round: 1, control: "A"}; if (!newLadder()) S.phase = "lobby"; },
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
  startHive() { S.recorded = false; S.game = "hive"; S.phase = "hive"; S.teams.forEach(t => t.score = 0); S.winner = null; S.L = null; S.H = {round: 1}; if (!newBoard()) S.phase = "lobby"; },
  hReveal(i) {
    const H = S.H; if (!H || H.shown[i]) return; H.shown[i] = true;
    if (H.sub === "award") { flash("reveal", {i, pts: 0, late: true}); return; }
    const pts = H.board.a[i][1] * mult(); H.bank += pts; flash("reveal", {i, pts});
    if (H.sub === "steal") return award(H.stealer, "steal");
    if (H.sub === "play" && H.shown.every(Boolean)) award(H.playing, "clear");
  },
  faceMiss() { if (S.H?.sub === "faceoff") flash("x", {n: 1, solo: true}); },
  choosePlay(t) { if (S.H?.sub !== "faceoff") return; S.H.playing = t; S.H.sub = "play"; flash("play", {team: t}); if (S.H.shown.every(Boolean)) award(t, "clear"); },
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
    name = String(name).replace(/,/g, "").trim(); if (S.phase !== "lobby" || !name || !["A", "B"].includes(t)) return;
    for (const x of S.teams) x.members = membersOf(x.id).filter(n => n.toLowerCase() !== name.toLowerCase()).join(", ");
    team(t).members = [...membersOf(t), name].join(", ");
  },
  moveMember(name, from) { A.joinTeam(name, other(from)); },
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
  return `<div class="nowbar" role="status"><span>Do this now</span><p>${t}</p></div>`;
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
    ${S.phase !== "lobby" ? `<button class="tbtn fix" data-act="fix">Fix</button><button class="tbtn danger" data-confirm="toLobby">Setup</button>` : ""}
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
  if (H.sub === "faceoff") ctrl = `<h3>Face-off<small>Reveal what the two buzzers say, then pick who plays</small></h3>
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
  const foot = H.sub === "faceoff" ? `<div class="status">Face-off · first to buzz in</div>`
    : H.sub === "play" ? `<div class="hfoot"><div class="status t${H.playing}"><b>${esc(tName(H.playing))}</b> playing</div><div class="strikes">${[1, 2, 3].map(k => `<i class="${H.strikes >= k ? "on" : ""}">✕</i>`).join("")}</div></div>`
    : H.sub === "steal" ? `<div class="hfoot"><div class="status t${H.stealer}"><b>${esc(tName(H.stealer))}</b> can steal with one answer</div><div class="strikes">${[1, 2, 3].map(() => `<i class="on">✕</i>`).join("")}</div></div>`
    : `<div class="status done t${H.result?.team}"><b>${esc(tName(H.result?.team))}</b> take ${H.result?.pts ?? 0}</div>`;
  let overlay = "";
  if (isNew && f.k === "x") overlay = `<div class="xover">${Array.from({length: f.solo ? 1 : f.n}, () => "<i>✕</i>").join("")}</div>`;
  if (isNew && f.k === "award") overlay = (f.miss ? `<div class="xover"><i>✕</i></div>` : "") + `<div class="banner t${f.team}"><div><small>${f.how === "steal" ? "Stolen" : f.how === "defend" ? "Steal failed" : "Board cleared"}</small><b>${esc(tName(f.team))} +${f.pts}</b></div></div>`;
  if (isNew && f.k === "play") overlay = `<div class="banner t${f.team}"><div><small>Playing this board</small><b>${esc(tName(f.team))}</b></div></div>`;
  return `<div class="gstage">${scorebar(center, H.sub === "award" ? null : ctl, label, isNew && f.k === "award" ? f.team : null)}<div class="hivewrap"><div class="hq lit-ice">${esc(b.q)}</div><div class="board" style="--r:${rowsN}">${slots}</div>${foot}</div></div>${overlay}`;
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
  ({correct: () => { SFX.ding(); SFX.correct(6); }, wrong: () => { if (!f.time) SFX.strike(); }, given: SFX.whoosh, reveal: () => f.late ? SFX.flip() : SFX.ding(), x: SFX.strike, play: SFX.whoosh, award: () => { if (f.miss) SFX.strike(); SFX.bank(); setTimeout(() => AU.on && SFX.fanfare(), 350); }, win: () => {}}[f.k] || (() => {}))();
}
function fxFor(f) {
  const tc = id => id === "B" ? ["#ffffff", "#ffb3c4", "#ff6b8b"] : ["#ffffff", "#b9bec8", "#86a8ff"];
  if (f.k === "correct") {
    const row = $(`.wrow[data-i="${f.i}"]`); const c = centerOf(row);
    if (c) { FX.burst(c.x, c.y, {n: 60, colors: tc(f.team), speed: 8, spread: c.w}); const p = document.createElement("div"); p.className = `plus t${f.team}`; p.textContent = "+" + f.pts; p.style.left = (c.x + c.w / 2 + 40) + "px"; p.style.top = c.y + "px"; $(".scr")?.append(p); }
  } else if (f.k === "reveal" && !f.late) {
    const c = centerOf($(`.slot[data-i="${f.i}"]`)); if (c) FX.burst(c.x, c.y, {n: 34, colors: ["#ffffff", "#b9bec8", "#e0b454"], speed: 6, spread: c.w * .8});
  } else if (f.k === "award") {
    const v = centerOf($("#hbank")), plate = centerOf($(`.tplate.t${f.team}`));
    if (v && plate) FX.stream(v.x, v.y, plate.x, plate.y, {n: 40, colors: ["#e0b454", "#fff1b8", "#ffffff"]});
  }
}
function phaseSound() {
  if (!AU.on) return;
  ({links: SFX.sting, hive: SFX.sting, over: SFX.fanfare, lobby: SFX.whoosh}[S.phase] || (() => {}))();
}
function centerOf(el) { if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height}; }
addEventListener("resize", () => { if (VIEW() === "screen") render(); });

/* ---------- boot ---------- */
let connectedFor = null;
async function boot() {
  const v = VIEW();
  if (v === "host") { const u = lsGet(LS_USED); if (Array.isArray(u)) u.forEach(id => used.add(id)); mergeGen(lsGet(LS_GEN)); }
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
  hide() { if (curView === "host" && S.L?.clock?.running) act("lClock"); curView = ""; app.innerHTML = ""; FX.stopConfetti(); },
  render,
  clock: () => S.phase === "links" && S.L?.clock?.running ? {key: "gn" + S.L.clock.endsAt, left: clockLeft()} : null,
  timedOut: () => S.flash?.k === "wrong" && !!S.flash.time && now() - S.flash.at < 4000,
  teamCard(name) {
    const t = teamWith(name);
    if (S.phase === "lobby") return {t: "team", opts: S.teams.map(x => [x.id, x.name]), cur: t};
    return {t: "wait", h: t ? `You're on ${tName(t)}` : "Watch the TV", p: t ? "Play out loud with your team. Your phone isn't needed for this game." : "The game has started. Ask the host to add you to a team."};
  },
  pickTeam: (name, t) => { if (VIEW() === "host" && S.phase === "lobby" && ["A", "B"].includes(t) && teamWith(name) !== t) act("joinTeam", name, t); },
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
    const cols = ["#ffffff", "#b9bec8", "#86a8ff", "#2b62f0", "#e0b454"];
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
      else { cx.globalCompositeOperation = "lighter"; cx.fillStyle = p.col; cx.shadowColor = p.col; cx.shadowBlur = 12 * dpr; cx.beginPath(); cx.arc(0, 0, p.s, 0, Math.PI * 2); cx.fill(); }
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
    stopConfetti() { confettiOn = false; },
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
/* ================= everyone's own phone (GitHub version only): the host keeps the roster and sends each phone one
   small "card" saying what to show; the phone sends back one action at a time ================= */
const nameKey = s => String(s).normalize("NFKC").toLowerCase().trim();
const cleanName = s => (typeof s === "string" ? s : "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14).trim();
// Two sites: the host and TV use the main address, players use /play/
const ON_PLAY = /\/play\/(index\.html)?$/.test(location.pathname), SITE = () => location.href.split("#")[0].replace(/play\/(index\.html)?$/, "");
const playURL = () => new URL("play/", SITE()).href, playShort = () => playURL().replace(/^https?:\/\//, "").replace(/\/$/, "");
const joinHash = () => { const m = /^#j=([\w-]{16})\.([\w-]{87})$/.exec(location.hash); return m && {room: m[1], pub: m[2]}; };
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
    else if (cur === undefined && m.lobby()) x.seats[g] = m.addSeat(x.name) || null; // added once; a row the host deletes stays deleted
    else if (cur) x.seats[g] = null; else return null;
    save(); return x.seats[g];
  }
  function card(x) {
    const m = mod(), g = gid();
    if (!m) return {t: "wait", h: "You're in", p: "The host is picking a game. Keep this page open."};
    if (!m.seats) return m.teamCard ? m.teamCard(x.name) : {t: "wait", h: "No phone needed", p: "This game is played out loud."};
    const id = bind(x); if (id) return m.card(id);
    const free = m.seats().filter(p => !owner(g, p.id));
    return free.length ? {t: "pick", opts: free.map(p => [p.id, p.name])} : {t: "wait", h: "This game has started", p: "Your name isn't in it. You'll join when the next one is set up."};
  }
  function push(x, force) {
    const c = card(x), left = c.left, s = JSON.stringify({...c, left: 0}), l = last[x.pid];
    if (!force && l && l.s === s && now() - l.at < 8000) return;
    last[x.pid] = {s, at: now()}; link?.send(x.pid, {...c, name: x.name, left});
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
    if (m.a === "act") { const id = bind(x); if (id) mod().input(id, m); }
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
    if (!b) { b = document.createElement("button"); b.id = "phonechip"; b.className = "tbtn"; b.onclick = open; document.body.append(b); }
    const t = live ? `Phones: ${roster.filter(here).length} of ${roster.length}` : "Phones: connecting"; if (b.textContent !== t) b.textContent = t;
    if (dlg.open) list();
  }
  function qr(text) { const q = qrcode(0, "L"); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="QR code to join" shape-rendering="crispEdges"><rect x="-4" y="-4" width="${n + 8}" height="${n + 8}" fill="#fff"/><path d="${d}" fill="#0f0f10"/></svg>`; }
  function list() {
    const h = roster.map(x => `<div><span>${esc(x.name)}</span><span>${here(x) ? "connected" : "not connected"} <button class="pick" data-kick="${esc(x.pid)}" aria-label="Remove ${esc(x.name)}'s phone">Remove</button></span></div>`).join("") || `<p class="note">Nobody has joined yet.</p>`, e = dlg.querySelector(".histlist");
    if (e && e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  }
  function open() {
    if (!room) return;
    dlg.innerHTML = `<h2 id="phones-h">Players' phones</h2><div class="joinrow">${qr(url())}<div><p class="note">Scan with the phone's camera, or go to <b>${esc(playShort())}</b> and type <b class="roomcode">${esc(code)}</b>. No app and no account. Use your own name.</p><button class="ghost-cta" data-copy>Copy the link to text it</button></div></div><div class="histlist"></div><p class="note">Anyone with this link can join, so only give it to people playing.</p><button class="ghost-cta" data-newroom>New room: removes every phone</button><button class="big-cta" data-close>Done</button>`;
    list(); dlg.showModal();
  }
  function kick(pid) { roster = roster.filter(x => x.pid !== pid); delete last[pid]; delete seen[pid]; save(); link.send(pid, {t: "join", msg: "The host removed this phone. Type your name to come back."}); chip(); }
  dlg.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if ("close" in b.dataset) return dlg.close();
    if (b.dataset.kick) return kick(b.dataset.kick);
    if ("copy" in b.dataset) { try { await navigator.clipboard.writeText(url()); b.textContent = "Copied"; } catch { b.textContent = "Couldn't copy. Use the QR code."; } return; }
    if ("newroom" in b.dataset) { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Tap again to remove every phone"; return; } link.close(); try { localStorage.removeItem(LS); } catch {} location.reload(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") link?.wake(); });
  addEventListener("online", () => link?.wake());
  /* the TV runs in the host's browser, so it reads the join link from there */
  const tvQR = () => { const s = lsGet(LS); return s?.room && s.keys?.pub ? `<div class="tvjoin">${qr(`${playURL()}#j=${s.room}.${s.keys.pub}`)}<p>Scan, or go to</p><b class="tvurl">${playShort().split("/").map(esc).join("/<wbr>")}</b><p>and type</p><b class="tvcode">${esc(s.code || "")}</b></div>` : ""; };
  function tvJoin(show) { let e = $("#tvjoin"); document.body.classList.toggle("tvj", !!show && !!lsGet(LS)?.room); if (!show) return e?.remove(); if (!e) { e = document.createElement("div"); e.id = "tvjoin"; document.body.append(e); } const s = (lsGet(LS)?.room || "") + (lsGet(LS)?.code || ""); if (e.dataset.r !== s) { e.dataset.r = s; e.innerHTML = tvQR(); } }
  return {start, tvJoin, has: (g, id) => { const x = owner(g, id); return !!x && here(x); }, qrPanel: () => room ? qr(url()) : "", flush: () => tick(), code: () => code, get roster() { return roster; }};
})();
/* ================= the player's phone ================= */
window.Play = (() => {
  const app = $("#app-hub"); let link, c = null, until = 0, live = 0, at = 0, sent = null, sel = null, kick = null, key = "", j, err = "", typed = "", wl = null;
  const send = m => link?.send(m);
  const act = m => { sent = {...m, a: "act", k: c.k, at: now()}; send(sent); if (c.t !== "mo") draw(); }; // a controller screen keeps its own feedback
  let offset = 0, bestRtt = 1e9;
  function onMsg(m) {
    if (Array.isArray(m?.sync)) { const [t, h] = m.sync.map(Number), rtt = now() - t; if (rtt >= 0 && rtt < bestRtt) { bestRtt = rtt; offset = h - (t + rtt / 2); } return; } // keep the fastest round trip
    if (!m || typeof m !== "object") return; at = now();
    const before = JSON.stringify({...c, left: 0}), after = JSON.stringify({...m, left: 0});
    if (Number.isFinite(m.left)) until = now() + m.left; else until = 0;
    c = m; if (c.k + c.t !== key) { key = c.k + c.t; sent = sel = kick = null; }
    if (c.t === "join" && c.msg) err = String(c.msg); if (c.done || c.t === "wait") sent = sel = kick = null;
    if (c.t !== "join" && c.name) { const s = lsGet("gn-me-" + j.room) || {}; lsSet("gn-me-" + j.room, {...s, name: c.name}); }
    if (before !== after) draw();
  }
  const list = v => Array.isArray(v) ? v.slice(0, 40) : [];
  const opts = (o, cls = "") => `<div class="vlist">${o.map(([id, n]) => `<button class="vbtn ${cls}" data-opt="${esc(id)}">${esc(n)}</button>`).join("")}</div>`;
  function draw() {
    let b; const back = `<button class="ghost-cta" data-back>Go back</button>`, t = c?.t;
    if (!c) b = `<div class="panel"><h2>${live ? "Waiting for the host" : "Connecting"}</h2><p class="note">${live ? "The host needs Game Night open on their laptop." : "This takes a few seconds. If it stays here, try mobile data instead of Wi-Fi."}</p></div>`;
    else if (t === "join") b = `<form class="panel" id="joinform"><h2>What's your name?</h2><label class="note" for="jname">Use the name the host knows you by.</label><input class="fld" id="jname" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="go" value="${esc(typed || lsGet("gn-me-" + j.room)?.name || "")}" ${err ? `aria-describedby="jerr" aria-invalid="true"` : ""}>${err ? `<p class="note lit-red" id="jerr" role="alert">${esc(err)}</p>` : ""}<button class="big-cta">Join</button></form>`;
    else if (t === "team") b = `<div class="panel"><h2>Pick your team</h2><p class="note">${c.cur ? "Tap the other team to switch. The host can move you too." : "Tap the team you're on."}</p><div class="vlist">${list(c.opts).map(([id, n]) => `<button class="vbtn ${id === c.cur ? "on" : ""}" data-opt="${esc(id)}" aria-pressed="${id === c.cur}">${esc(n)}${id === c.cur ? "<small>You're on this team</small>" : ""}</button>`).join("")}</div></div>`;
    else if (t === "mo") b = Pad.html(c);
    else if (t === "pick") b = `<div class="panel"><h2>Which one is you?</h2><p class="note">Tap your own name.</p>${opts(list(c.opts))}</div>`;
    else if (sent && t !== "mo") b = `<div class="panel"><h2>Sending</h2><p class="note">Hold on a second.</p></div>`;
    else if (c.done) b = `<div class="panel"><h2>${t === "vote" ? "Vote cast" : "Locked in"}</h2><p class="note">${t === "vote" ? "Only the host can see who you picked." : "Look at the TV."}</p></div>`;
    else if (t === "vote") { const who = list(c.opts).find(o => o[0] === sel); b = who ? `<div class="panel"><h2>Vote ${esc(who[1])} out?</h2><button class="big-cta" data-ok>Cast my vote</button>${back}</div>` : `<div class="panel"><h2>Who should leave ${c.team ? "your team" : "the line"}?</h2>${opts(list(c.opts), "out")}</div>`; }
    else if (t === "ask" && c.kick && kick == null) b = `<div class="panel"><h2>How hard do you kick?</h2><p class="note">You're ${+c.depth || 0} metres down. Right: you rise that far. Wrong: you sink half of it.</p><div class="vlist">${[10, 20, 30].map(n => `<button class="vbtn" data-kick="${n}">${n} metres</button>`).join("")}</div></div>`;
    else if (t === "ask") b = `<h2 class="phq">${esc(c.q)}</h2><div class="vlist">${list(c.o).map((o, i) => `<button class="vbtn opt" data-c="${i}"><i>${"ABCD"[i]}</i>${esc(o)}</button>`).join("")}</div>`;
    else if (t === "tank") b = `<div class="panel"><h2>${c.risk ? "Grab a tank" : "Puncture a tank"}</h2><p class="note">${c.risk ? "You're safe if nobody else grabs yours and it isn't punctured." : "You got it right. Pick one to puncture."}</p><div class="tankpick">${Array.from({length: Math.min(6, +c.n || 0)}, (_, i) => `<button class="vbtn" data-c="${i}">${i + 1}</button>`).join("")}</div></div>`;
    else b = `<div class="panel"><h2>${esc(c.h)}</h2><p class="note">${esc(c.p)}</p></div>`;
    app.innerHTML = `<div class="booth"><div class="bhead"><b>${esc(c?.name || "Game Night")}</b><span class="num" id="ptime">${until && !c.done ? mmss(until - now()) : ""}</span></div><p class="note" id="pconn" role="status">${conn()}</p>${b}</div>`;
    if (t === "mo" && !sent) Pad.mount(c, app, v => act({v}), () => offset);
    if (t !== "join") { const h = app.querySelector("h2"); if (h) { h.tabIndex = -1; } }
  }
  const conn = () => !live ? "Reconnecting. Keep this page open." : c && now() - at > 22000 ? "Can't reach the host right now. Still trying." : "";
  async function wake() { try { if (!wl) { wl = await navigator.wakeLock?.request("screen"); wl?.addEventListener("release", () => wl = null); } } catch {} }
  app.addEventListener("submit", e => { if (e.target.id !== "joinform") return; e.preventDefault(); typed = cleanName($("#jname").value); err = nameKey(typed) ? "" : "Type your name."; if (err) return draw(); e.target.querySelector("button").textContent = "Joining"; send({a: "join", name: typed}); });
  app.addEventListener("click", e => {
    if (!j) return; wake(); const b = e.target.closest("button"), d = b?.dataset; if (!b || !c) return;
    if ("back" in d) { sel = null; return draw(); }
    if ("ok" in d) return act({v: sel});
    if (d.opt && c.t === "pick") return send({a: "seat", id: d.opt});
    if (d.opt && c.t === "team") return send({a: "team", id: d.opt});
    if (d.opt && c.t === "vote") { sel = d.opt; return draw(); }
    if (d.kick) { kick = +d.kick; return draw(); }
    if (d.c) return act({c: +d.c, kick: kick || 0});
  });
  async function start(where) {
    j = where; document.title = "Game Night phone"; draw();
    if (!window.isSecureContext) { app.innerHTML = `<div class="booth"><div class="panel"><h2>Use the https link</h2><p class="note">Ask the host for the link again.</p></div></div>`; return; }
    const me = lsGet("gn-me-" + j.room), go = saved => linkPhone({...j, saved, onMsg, onState: n => { const was = live; live = n; if (n && !was) send({a: "hi", need: 1}); if (!!n !== !!was) draw(); }});
    try { try { link = await go(me?.saved); } catch { link = await go(null); } } catch { app.innerHTML = `<div class="booth"><div class="panel"><h2>That link didn't work</h2><p class="note">Scan the code on the TV again.</p></div></div>`; return; }
    lsSet("gn-me-" + j.room, {...me, saved: link.saved});
    let i = 0; [0, 400, 900, 1500, 2500].forEach(d => setTimeout(() => send({a: "sync", t: now()}), d)); setInterval(() => send({a: "sync", t: now()}), 15000);
    setInterval(() => { if (++i % 10 === 0) { if (sent && now() - sent.at > 1500) { sent.at = now(); send(sent); } else if (i % 20 === 0 || !c) send({a: "hi", need: !c || now() - at > 12000 ? 1 : 0}); }
      const e = $("#ptime"); if (e) { const s = until && !c?.done ? mmss(until - now()) : ""; if (e.textContent !== s) e.textContent = s; }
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
/* ================= phone as a controller: reads the motion sensors and turns a swing into one small message ================= */
// Samples are degrees per second around the phone's x (b), y (g) and z (a) axes.
const Swing = {
  MIN: 300,
  detect(samples) {
    let best = null, peak = 0;
    for (const s of samples) { const m = Math.max(Math.abs(s.b), Math.abs(s.g)); if (m > peak) { peak = m; best = s; } }
    if (!best || peak < Swing.MIN) return null;
    const dir = Math.abs(best.g) >= Math.abs(best.b) ? (best.g > 0 ? "right" : "left") : (best.b > 0 ? "up" : "down");
    return {dir, power: Math.min(1, Math.round(peak / 800 * 100) / 100), t: best.t};
  }
};
const Pad = (() => {
  let on = false, got = false, buf = [], ori = null, base = null, onSwing = null, last = 0, rise = null, loop = 0;
  const askFirst = () => typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function"; // iPhone asks once, from a tap
  function listen() {
    if (on) return; on = true;
    addEventListener("devicemotion", e => { const r = e.rotationRate; if (!r || (r.alpha == null && r.beta == null)) return; got = true;
      const s = {t: performance.now(), a: r.alpha || 0, b: r.beta || 0, g: r.gamma || 0}; buf.push(s); while (buf.length && s.t - buf[0].t > 900) buf.shift();
      // fire the moment the swing has peaked, not after a fixed wait
      const m = Math.max(Math.abs(s.b), Math.abs(s.g)); if (s.t - last < 450) return;
      if (m > Swing.MIN && (!rise || m > rise.m)) rise = {m, t: s.t};
      else if (rise && (m < rise.m * .6 || s.t - rise.t > 50)) { const sw = Swing.detect(buf.filter(x => x.t > rise.t - 250)); rise = null; if (sw) { last = s.t; onSwing?.(sw); } } });
    addEventListener("deviceorientation", e => { if (e.beta != null) ori = {b: e.beta, g: e.gamma}; });
  }
  async function enable() {
    try { if (askFirst()) { if (await DeviceMotionEvent.requestPermission() !== "granted") return false; try { await DeviceOrientationEvent.requestPermission?.(); } catch {} } listen(); return true; } catch { return false; }
  }
  if (!askFirst()) listen();
  const ARROW = {left: "←", right: "→", up: "↑"}, needBtn = () => askFirst() && !got;
  const motionBtn = () => needBtn() ? `<button class="big-cta" data-pad="motion">Turn on motion</button><p class="note">So your swings count. Or use the buttons below.</p>` : "";
  function html(c) {
    const ev = c.ev;
    if (ev === "practice") return `<div class="panel"><h2>Practice your swing</h2><p class="note">The host is picking an event. Hold your phone firmly and swing to test it.</p>${motionBtn()}<div class="padout" id="padout" aria-live="polite">${got ? "Swing!" : "Waiting for motion"}</div></div>`;
    if (ev === "bowl") return `<div class="panel"><h2>Frame ${c.frame} of ${c.of} · ball ${c.roll}</h2><label class="note" for="aim">Aim</label><input type="range" id="aim" class="aim" min="-80" max="80" value="0"><div class="pins">${MotionRules.PINS.map((p, i) => `<i class="${c.standing.includes(i) ? "up" : ""}" style="--x:${p[0]};--y:${p[1]}"></i>`).join("")}</div>${motionBtn()}
      ${got || askFirst() ? `<button class="grip" data-pad="grip">Hold here, swing your arm forward, let go</button>` : ""}<details class="adv" ${got || askFirst() ? "" : "open"}><summary>Use buttons instead</summary><label class="note" for="pw">Power</label><input type="range" id="pw" min="10" max="100" value="65"><label class="note" for="sp">Curl</label><input type="range" id="sp" min="-100" max="100" value="0"><button class="ghost-cta" data-pad="roll">Roll it</button></details></div>`;
    if (ev === "arch") return `<div class="panel"><h2>Arrow ${c.n} of ${c.of}</h2><p class="note">Wind ${c.wind > 0 ? "→" : c.wind < 0 ? "←" : ""} ${Math.abs(Math.round(c.wind * 20))}. ${got ? "Tilt to aim. Hold to draw, let go to shoot." : "Drag on the target to aim. Hold to draw, let go to shoot."}</p>${motionBtn()}<canvas class="tgt" id="tgt" width="600" height="600" aria-label="Target: hold to draw, let go to shoot"></canvas></div>`;
    if (ev === "duel") return c.st === "done" ? `<div class="panel"><h2>Swung</h2><p class="note">Look at the TV.</p></div>`
      : `<div class="panel duel"><h2>${c.st === "cue" ? `<span class="cue">${ARROW[c.cue]}</span> Swing!` : "Wait for the arrow"}</h2><p class="note">${c.st === "cue" ? "Swing that way now." : "Hold the phone like a sword. Swinging early loses the point."}</p>${motionBtn()}<div class="arrows">${["left", "up", "right"].map(d => `<button class="vbtn" data-pad="dir" data-d="${d}" aria-label="Swing ${d}">${ARROW[d]}</button>`).join("")}</div></div>`;
    if (ev === "pong") return `<div class="panel"><h2>${c.role === "serve" ? "Your serve" : c.role === "hit" ? "Swing when it reaches you" : "Their shot"}</h2><p class="note">You ${c.me} · them ${c.them}. ${c.role === "wait" ? "Get ready." : "Watch the ball on the TV."}</p>${motionBtn()}<div class="bat"><button class="vbtn" data-pad="bat" data-k="back" ${c.role === "wait" ? "disabled" : ""}>Backhand</button><button class="vbtn" data-pad="bat" data-k="fore" ${c.role === "wait" ? "disabled" : ""}>Forehand</button></div></div>`;
    return `<div class="panel"><h2>Look at the TV</h2></div>`;
  }
  // Wire up one screen. `send(v)` delivers the result; it is called at most once per screen.
  function mount(c, root, send, offset) {
    onSwing = null; cancelAnimationFrame(loop); let done = false; const once = v => { if (done) return; done = true; onSwing = null; navigator.vibrate?.(30); const p = root.querySelector(".panel"); if (p) { p.classList.add("hitflash"); const h = p.querySelector("h2"); if (h && (c.ev === "pong" || c.ev === "duel")) h.textContent = "Swung"; } send(v); };
    root.querySelector('[data-pad="motion"]')?.addEventListener("click", async () => { if (await enable()) { root.querySelector('[data-pad="motion"]')?.nextElementSibling?.remove(); root.querySelector('[data-pad="motion"]')?.remove(); } });
    const host = t => Date.now() - (performance.now() - t) + offset();
    if (c.ev === "practice") onSwing = s => { const o = root.querySelector("#padout"); if (o) o.textContent = `${ARROW[s.dir] || "↓"} ${Math.round(s.power * 100)}%`; };
    if (c.ev === "bowl") {
      const g = root.querySelector('[data-pad="grip"]') || document.createElement("i"), aim = () => +root.querySelector("#aim").value / 100; let from = 0;
      g.addEventListener("pointerdown", e => { from = performance.now(); g.setPointerCapture?.(e.pointerId); g.classList.add("on"); });
      g.addEventListener("pointerup", () => { g.classList.remove("on"); const s = buf.filter(x => x.t >= from), end = buf.filter(x => x.t > performance.now() - 160);
        if (!s.length) return void (g.textContent = "No swing felt. Try again, or use the buttons below.");
        const peak = Math.max(...s.map(x => Math.abs(x.b))), spin = end.reduce((a, x) => a + x.g, 0) / Math.max(1, end.length);
        once({x: aim(), speed: Math.min(1, Math.max(.1, peak / 700)), spin: Math.max(-1, Math.min(1, spin / 500))}); });
      root.querySelector('[data-pad="roll"]').addEventListener("click", () => once({x: aim(), speed: +root.querySelector("#pw").value / 100, spin: +root.querySelector("#sp").value / 100}));
    }
    if (c.ev === "arch") {
      const cv = root.querySelector("#tgt"), x = cv.getContext("2d"); let drawFrom = 0, aimX = (Math.random() - .5) * .9, aimY = (Math.random() - .5) * .9, fx = null, fy = null; base = ori;
      const pos = () => { const t = performance.now() / 1000, hold = drawFrom ? (performance.now() - drawFrom) / 1000 : 0, sway = .05 + Math.max(0, hold - 2.5) * .08;
        let px = aimX, py = aimY; if (fx != null && !got) { px = fx; py = fy; } else if (ori && base) { px += (ori.g - base.g) / 30; py += (ori.b - base.b) / 30; }
        return [px + Math.sin(t * 1.7) * sway, py + Math.cos(t * 1.3) * sway, Math.min(1, hold / 1.5)]; };
      const frame = () => { const [px, py, pw] = pos(), r = 280; x.clearRect(0, 0, 600, 600);
        for (let i = 10; i >= 1; i--) { x.fillStyle = ["#f4f4f2", "#f4f4f2", "#2a2a2e", "#2a2a2e", "#2b62f0", "#2b62f0", "#ee5d61", "#ee5d61", "#e0b454", "#e0b454"][10 - i]; x.beginPath(); x.arc(300, 300, r * i / 10, 0, 7); x.fill(); }
        x.strokeStyle = "#86a8ff"; x.lineWidth = 6; x.beginPath(); x.arc(300 + px * r, 300 + py * r, 26, 0, 7); x.stroke(); if (pw) { x.lineWidth = 10; x.beginPath(); x.arc(300 + px * r, 300 + py * r, 40, -Math.PI / 2, -Math.PI / 2 + pw * Math.PI * 2); x.stroke(); }
        if (!done) loop = requestAnimationFrame(frame); };
      const at = e => { const b = cv.getBoundingClientRect(); fx = ((e.clientX - b.left) / b.width - .5) * 2 / .93; fy = ((e.clientY - b.top) / b.height - .5) * 2 / .93; };
      cv.addEventListener("pointerdown", e => { cv.setPointerCapture?.(e.pointerId); drawFrom = performance.now(); base = ori; if (!got) at(e); });
      cv.addEventListener("pointermove", e => { if (drawFrom && !got) at(e); });
      cv.addEventListener("pointerup", () => { if (!drawFrom) return; const [px, py, pw] = pos(); once({x: +px.toFixed(3), y: +py.toFixed(3), power: +pw.toFixed(2)}); });
      frame();
    }
    if (c.ev === "duel" && c.st !== "done") {
      const seen = performance.now(), go = (dir, t) => c.st === "cue" ? once({dir, rt: Math.max(0, Math.round(t - seen))}) : once({foul: true});
      onSwing = s => { if (c.st === "ready" && s.power < .6) return; go(s.dir === "down" ? "up" : s.dir, s.t); };
      root.querySelectorAll('[data-pad="dir"]').forEach(b => b.addEventListener("click", () => go(b.dataset.d, performance.now())));
    }
    if (c.ev === "pong" && c.role !== "wait") {
      onSwing = s => once({t: Math.round(host(s.t)), kind: s.dir === "left" ? "back" : "fore"});
      root.querySelectorAll('[data-pad="bat"]').forEach(b => b.addEventListener("pointerdown", () => once({t: Math.round(host(performance.now())), kind: b.dataset.k})));
    }
  }
  return {html, mount, enable, get got() { return got; }};
})();
/* ================= Low Air: divers answer in turn on one passed phone; wrong answers cost air ================= */
const LS_SUB = "sub-state-v1", SUB_ROUNDS = [5, 8, 12], RISE_Q = 5, MAX_DIVERS = 20, PASS = 3000, GRACE = 1500;
// Rules, kept free of the page so they can be tested on their own.
const DiveRules = {
  tanks: risk => Math.min(6, Math.max(3, risk.length + 1)),
  // A tank saves you if you alone grabbed it and it isn't punctured. The most-picked tank is punctured; ties go to `rnd`.
  tankResult(risk, picks, n, rnd) {
    const votes = Array(n).fill(0); for (const [id, c] of Object.entries(picks)) if (!risk.includes(id)) votes[c]++;
    const max = Math.max(...votes), top = votes.map((v, i) => v === max ? i : -1).filter(i => i >= 0), burst = top[Math.floor(rnd * top.length)];
    const grabs = risk.map(id => picks[id]).filter(c => c != null);
    return {burst, hit: risk.filter(id => picks[id] == null || picks[id] === burst || grabs.filter(c => c === picks[id]).length > 1)};
  },
  // Who takes the phone, in what order: the first person moves along one place each round so nobody always goes first.
  order: (ids, round) => ids.map((_, i) => ids[(i + Math.max(0, round - 1)) % ids.length]),
  // Passing time sits in front of the answer time. `own`: everyone answers at once on their own phone.
  turnClock: (t, sec, own) => ({passUntil: own ? 0 : t + PASS, endsAt: t + (own ? 0 : PASS) + sec * 1000}),
  // The phone has just shown this turn: the pass starts now, so a slow connection never eats answer time.
  turnSeen: (c, t, sec) => t > c.endsAt ? null : DiveRules.turnClock(t, sec, false),
  riseBy: (kick, right) => right ? kick : -Math.round(kick / 2),
  winners: ps => { const top = ps.some(p => p.depth <= 0) ? ps.filter(p => p.depth <= 0) : ps.filter(p => p.depth === Math.min(...ps.map(x => x.depth))); const best = Math.max(...top.map(p => p.score)); return top.filter(p => p.score === best).map(p => p.id); }
};
window.SUB = (() => {
  const app = $("#app-sub");
  let curView = "", db = null, ref = null, connected = false, S, MC = [], GEN = [], used = new Set(), loaded = false, sampleApi = null, genBusy = false, lastPhase = null, undo = [];
  const fresh = k => ({rev: k?.rev || 0, phase: "lobby", ps: k?.ps || [], rounds: k?.rounds || 8, sec: k?.sec || 15, order: [], turn: 0, passUntil: 0, hold: false, round: 0, q: null, ans: {}, kick: {}, own: !!window.Phones, risk: [], picks: {}, res: null, endsAt: 0, k: "", win: [], timed: false});
  const sane = s => s && typeof s === "object" && Array.isArray(s.ps) && s.phase ? {...fresh(), ...(s = window.scrub(s)), ps: s.ps.filter(p => p?.id && typeof p.name === "string"), ...(["ask", "tank", "rise"].includes(s.phase) && !s.order?.length ? {phase: "lobby"} : {})} : null;
  S = sane(lsGet(LS_SUB)) || fresh();
  let bc = null; try { bc = new BroadcastChannel("party-sub"); } catch {}
  const OPEN = ["ask", "tank", "rise"], isOpen = () => OPEN.includes(S.phase);
  const passing = () => isOpen() && !S.own && now() < S.passUntil, whoId = () => S.order[S.turn], who = () => P(whoId());
  const left = () => S.endsAt ? Math.max(0, S.endsAt - now()) : 0;
  const P = id => S.ps.find(p => p.id === id), pool = () => MC.concat(GEN);
  let writing = false, dirty = false;
  async function commit() {
    lsSet(LS_SUB, S); try { bc?.postMessage(S); } catch {}
    if (!ref) return; dirty = true; if (writing) return; writing = true;
    while (dirty) { dirty = false; try { await ref.set(JSON.parse(JSON.stringify(S))); } catch (e) { console.warn(e); } }
    writing = false;
  }
  function act(fn, ...a) {
    const snap = JSON.stringify(S), rev = S.rev;
    if (A[fn](...a) === false) return;
    if (JSON.stringify(S) === snap) return render();
    if (!["answer", "tap", "seen", "skip", "pause", "resume"].includes(fn)) { undo.push(snap); if (undo.length > 20) undo.shift(); }
    S.rev = rev + 1; commit(); render();
  }
  function draw() {
    let av = pool().filter(r => !used.has(hash(normKey(r[0])))); if (!av.length) { used.clear(); av = pool(); }
    const r = av[Math.floor(Math.random() * av.length)]; used.add(hash(normKey(r[0]))); lsSet("sub-used", [...used]);
    const o = r.slice(1).map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    return {q: r[0], o, a: o.indexOf(r[1])};
  }
  const startTurn = () => { S.k = S.phase + S.round + "-" + S.turn + "-" + uid(); Object.assign(S, DiveRules.turnClock(now(), S.sec, S.own)); S.timed = false; S.hold = false; };
  const open = phase => { S.own = !!window.Phones; S.phase = phase; S.ans = {}; S.picks = {}; S.kick = {}; S.res = null; S.order = DiveRules.order(need().map(p => p.id), S.round); S.turn = 0; startTurn(); };
  const need = () => S.phase === "tank" ? S.ps.filter(p => S.risk.includes(p.id) || !p.out) : S.ps;
  const got = () => need().filter(p => answered(p.id)).length;
  const answered = id => (S.phase === "tank" ? S.picks : S.ans)[id] != null;
  const nextTurn = timed => { if (!S.own && S.turn + 1 < S.order.length) { S.turn++; startTurn(); } else A.close(timed); };
  const A = {
    remove(id) { S.ps = S.ps.filter(p => p.id !== id); const i = S.order.indexOf(id); if (i < 0) return; S.order.splice(i, 1); if (!isOpen()) return; if (!S.ps.length) { S = {...fresh(S), ps: []}; return; } if (S.own) { if (got() >= need().length) A.close(false); } else if (i < S.turn) S.turn--; else if (i === S.turn) { if (S.turn >= S.order.length) A.close(false); else startTurn(); } },
    addRows() { for (let i = 0; i < 5 && S.ps.length < MAX_DIVERS; i++) S.ps.push(blank()); },
    set(k, v) { S[k] = +v; },
    start() { const named = S.ps.filter(p => p.name.trim()); if (named.length < 2) return toast("Add at least two players."), false; S.ps = named.map(p => ({...p, name: p.name.trim()})); S.ps.forEach(p => Object.assign(p, {air: 3, out: false, score: 0, streak: 0, depth: 0})); S.round = 1; S.win = []; S.q = draw(); open("ask"); },
    answer(c, kick) { const id = whoId(); if (S.phase === "tank") S.picks[id] = c; else { S.ans[id] = c; if (S.phase === "rise") S.kick[id] = kick; } nextTurn(false); },
    seen() { const c = DiveRules.turnSeen(S, now(), S.sec); if (!c) return false; Object.assign(S, c); },
    tap(id, c, kick) { if (S.phase === "tank") S.picks[id] = c; else { S.ans[id] = c; if (S.phase === "rise") S.kick[id] = kick; } if (need().every(p => answered(p.id))) A.close(false); },
    skip(timed) { if (!isOpen()) return false; nextTurn(timed); },
    pause() { if (!isOpen()) return false; S.hold = true; S.endsAt = 0; S.passUntil = 0; },
    resume() { if (!isOpen()) return false; startTurn(); },
    close(timed) {
      if (!isOpen()) return false; S.endsAt = 0; S.passUntil = 0; S.hold = false; S.timed = !!timed;
      if (S.phase === "ask") {
        const right = S.ps.filter(p => S.ans[p.id] === S.q.a).map(p => p.id), back = [];
        for (const p of S.ps) { const ok = right.includes(p.id); if (ok) p.score += 100; p.streak = ok ? p.streak + 1 : 0; if (p.out && p.streak >= 2) { p.out = false; p.air = 1; back.push(p.id); } }
        S.risk = S.ps.filter(p => !p.out && !right.includes(p.id)).map(p => p.id); S.res = {right, back}; S.phase = "asked";
      } else if (S.phase === "tank") {
        S.res = DiveRules.tankResult(S.risk, S.picks, DiveRules.tanks(S.risk), Math.random());
        for (const id of S.res.hit) { const p = P(id); if (p) { p.air--; if (p.air <= 0) { p.air = 0; p.out = true; p.streak = 0; } } } S.phase = "tanked";
      } else {
        S.res = {moves: {}}; for (const p of S.ps) { const kick = S.kick[p.id] || 10, m = DiveRules.riseBy(kick, S.ans[p.id] === S.q.a); S.res.moves[p.id] = m; p.depth = Math.max(0, p.depth - m); } S.phase = "risen";
      }
    },
    next() {
      if (S.phase === "asked" && S.risk.length) return open("tank");
      if (S.phase === "asked" || S.phase === "tanked") {
        if (S.round >= S.rounds) { S.phase = "riseIntro"; S.round = 0; S.ps.forEach(p => p.depth = p.out ? 110 : 100 - 8 * p.air); return; }
        S.round++; S.q = draw(); return open("ask");
      }
      if (S.phase === "riseIntro" || S.phase === "risen") {
        if (S.phase === "risen" && (S.round >= RISE_Q || S.ps.some(p => p.depth <= 0))) { S.win = DiveRules.winners(S.ps); S.phase = "over"; return; }
        S.round++; S.q = draw(); return open("rise");
      }
      return false;
    },
    lobby() { S = {...fresh(S), ps: S.ps}; }
  };
  const blank = () => ({id: uid().slice(0, 5), name: "", air: 3, out: false, score: 0, streak: 0, depth: 0});
  /* one answer at a time arrives from the pass-around phone */
  let seenK = null;
  function accept(m) {
    if (S.own) return;
    if (m?.seen) { if (curView === "host" && isOpen() && !S.hold && m.k === S.k && seenK !== S.k) { seenK = S.k; act("seen"); } return; }
    if (curView !== "host" || !m || !isOpen() || S.hold || m.k !== S.k || m.id !== whoId() || !Number.isInteger(m.c) || m.c < 0 || m.c >= (S.phase === "tank" ? DiveRules.tanks(S.risk) : 4)) return;
    act("answer", m.c, [10, 20, 30].includes(m.kick) ? m.kick : 10);
  }
  /* or from everyone's own phone */
  function input(id, m) {
    if (curView !== "host" || !S.own || !isOpen() || S.hold || m.k !== S.k || !need().some(p => p.id === id) || answered(id) || !Number.isInteger(m.c) || m.c < 0 || m.c >= (S.phase === "tank" ? DiveRules.tanks(S.risk) : 4)) return;
    act("tap", id, m.c, [10, 20, 30].includes(m.kick) ? m.kick : 10);
  }
  function card(id) {
    const p = P(id), w = (h, p) => ({t: "wait", h, p});
    if (S.phase === "lobby") return w("You're in", "Low Air starts soon. Keep this page open.");
    if (S.phase === "over") return w(S.win.includes(id) ? "You won" : "Game over", "Look at the TV.");
    if (!isOpen()) return w("Look at the TV", "The next question appears here.");
    if (S.hold) return w("Paused", "The host has paused the game.");
    if (!need().some(x => x.id === id)) return w("You're drifting", "Get two right in a row to come back.");
    const base = {k: S.k, done: answered(id), left: left()};
    return S.phase === "tank" ? {...base, t: "tank", n: DiveRules.tanks(S.risk), risk: S.risk.includes(id)} : {...base, t: "ask", q: S.q.q, o: S.q.o, kick: S.phase === "rise", depth: p.depth};
  }
  const addSeat = name => { while (S.ps.length < 8) S.ps.push(blank()); let p = S.ps.find(x => !x.name.trim() && document.activeElement?.id !== "dn-" + x.id); if (!p) { if (S.ps.length >= MAX_DIVERS) return null; S.ps.push(p = blank()); } p.name = name; S.rev++; commit(); render(); return p.id; };
  async function sendAnswer(m) {
    lsSet("party-pass", m); try { bc?.postMessage({pass: m}); } catch {}
    if (!db) return true;
    try { await db.doc("pass/sub").set(m); return true; } catch (e) { console.warn(e); return false; }
  }
  addEventListener("storage", e => { if (e.key === "party-pass") accept(lsGet("party-pass")); });
  /* the pass-around phone: 3 seconds to hand it over, then that diver answers */
  let ph = {k: null, at: 0, kick: null, sent: false};
  const phIn = () => Math.ceil((ph.at + PASS - now()) / 1000), phLeft = () => Math.max(0, ph.at + PASS + S.sec * 1000 - now());
  function phone() {
    if (ph.k !== S.k) { ph = {k: S.k, at: now(), kick: null, sent: false}; if (isOpen() && !S.hold && curView === "booth") sendAnswer({k: S.k, seen: 1}); }
    const w = who(); let b;
    if (!isOpen() || !w) b = `<div class="panel"><h2>${S.phase === "lobby" ? "Ready" : S.phase === "over" ? "Game over" : "Look at the TV"}</h2><p class="note">Keep this page open. The next turn appears here.</p></div>`;
    else if (S.hold) b = `<div class="panel"><h2>Paused</h2><p class="note">The host has paused the game.</p></div>`;
    else if (ph.sent) b = `<div class="panel"><h2>Locked in</h2><p class="note">Get ready to pass the phone.</p></div>`;
    else if (phIn() > 0) b = `<div class="panel passing"><p class="note">Pass the phone to</p><h2>${esc(w.name)}</h2><b class="passn">${phIn()}</b></div>`;
    else {
      const risk = S.risk.includes(w.id), opts = `<div class="vlist">${S.q.o.map((o, i) => `<button class="vbtn opt" data-ph="ans" data-id="${i}"><i>${"ABCD"[i]}</i>${esc(o)}</button>`).join("")}</div>`;
      b = `<div class="phme"><b>${esc(w.name)}</b><span class="num" id="subtime">${mmss(phLeft())}</span></div>`;
      if (S.phase === "tank") b += `<div class="panel"><h2>${risk ? "Grab a tank" : "Puncture a tank"}</h2><p class="note">${risk ? "You're safe if nobody else grabs yours and it isn't punctured." : "You got it right. Pick one to puncture. Keep it secret."}</p><div class="tankpick">${Array.from({length: DiveRules.tanks(S.risk)}, (_, i) => `<button class="vbtn" data-ph="ans" data-id="${i}">${i + 1}</button>`).join("")}</div></div>`;
      else if (S.phase === "rise" && ph.kick == null) b += `<div class="panel"><h2>How hard do you kick?</h2><p class="note">You're ${w.depth} metres down. Right: you rise that far. Wrong: you sink half of it.</p><div class="vlist">${[10, 20, 30].map(n => `<button class="vbtn" data-ph="kick" data-id="${n}">${n} metres</button>`).join("")}</div></div>`;
      else b += `<div class="phq">${esc(S.q.q)}</div>${opts}`;
    }
    app.innerHTML = `<div class="booth"><div class="bhead"><b>Low Air</b></div>${b}</div>`;
  }
  /* host */
  const turnText = () => S.own && !S.hold ? `Everyone answers on their own phone. ${got()} of ${need().length} in. It moves on when everyone has answered.` : S.hold ? "Paused. Click <b>Carry on</b> when you're ready." : `Pass the phone to <b>${esc(who()?.name)}</b>. It moves on by itself after each answer.`;
  function guide() {
    const t = {lobby: S.own ? "Players join by scanning the code on the TV, or you can type names. Then click <b>Start the dive</b>." : "Type each player's name. Open this link on your phone, tap <b>Pass-around phone</b> and lock it to that page, then click <b>Start the dive</b>.", ask: turnText(), asked: S.risk.length ? "Click the blue button. Everyone who missed it has to grab a tank." : "Nobody missed it. Click the blue button.", tank: turnText(), tanked: "Read out who lost air, then click the blue button.", riseIntro: "Last part: five questions to reach the surface. Click the blue button.", rise: turnText(), risen: "See who moved, then click the blue button.", over: "That's the game. Play again, or click <b>All games</b>."}[S.phase];
    return `<div class="nowbar" role="status"><span>Do this now</span><p>${t}</p></div>`;
  }
  const bar = () => `<div class="hbar"><div class="rd">Low Air<small>${S.phase === "lobby" ? "Setup" : /^ris/.test(S.phase) ? `To the surface${S.round ? `, ${S.round} of ${RISE_Q}` : ""}` : S.phase === "over" ? "Game over" : `Question ${S.round} of ${S.rounds}`}</small></div>${isOpen() ? `<div class="clock run"><span class="ledwin"><b class="led" id="subtime">${mmss(left())}</b></span><span class="st">${S.hold ? "Paused" : S.own ? "Answered" : passing() ? "Passing" : esc(who()?.name || "")}<br>${S.own ? got() : S.turn + 1} of ${S.own ? need().length : S.order.length}</span></div>` : ""}<span class="sp"></span><button class="tbtn" data-go="home">All games</button><a class="tbtn" href="${Hub.url}#screen" target="_blank" rel="noopener" style="text-decoration:none">Open TV window ↗</a><button class="tbtn" data-s="undo" ${undo.length ? "" : "disabled"}>Undo</button>${S.phase !== "lobby" ? `<button class="tbtn danger" data-s="lobby">Setup</button>` : ""}</div>`;
  const tapFor = () => { const l = S.own && isOpen() ? need().filter(p => !answered(p.id) && !Phones.has("sub", p.id)) : []; return l.length ? `<div class="tapfor"><p class="note">No phone connected. Tap their answer for them${S.phase === "rise" ? " (counts as a 10 metre kick)" : ""}:</p>${l.map(p => `<div><span>${esc(p.name)}</span><span>${Array.from({length: S.phase === "tank" ? DiveRules.tanks(S.risk) : 4}, (_, i) => `<button class="pick" data-s="tap" data-id="${esc(p.id)}" data-c="${i}" aria-label="${S.phase === "tank" ? "Tank " + (i + 1) : "Answer " + "ABCD"[i]} for ${esc(p.name)}">${S.phase === "tank" ? i + 1 : "ABCD"[i]}</button>`).join("")}</span></div>`).join("")}</div>` : ""; };
  const table = () => `<table class="ptable"><thead><tr><th>Diver</th><th class="n">${/^ris|over/.test(S.phase) ? "Depth" : "Air"}</th><th class="n">Score</th><th></th></tr></thead><tbody>${S.ps.map(p => `<tr><td>${esc(p.name)}${isOpen() && (S.phase === "tank" ? S.picks : S.ans)[p.id] != null ? ` <span class="badge s">In</span>` : ""}</td><td class="n">${/^ris|over/.test(S.phase) ? p.depth + " m" : p.out ? "Drifting" : p.air}</td><td class="n">${p.score}</td><td class="n"><button class="pick" data-s="remove" data-id="${esc(p.id)}">Remove</button></td></tr>`).join("")}</tbody></table>`;
  function host() {
    const names = ids => ids.map(id => esc(P(id)?.name || "")).join(", ") || "nobody"; let m;
    const ctl = `<div class="choice subctl"><button data-s="${S.hold ? "resume" : "pause"}">${S.hold ? "Carry on" : "Pause"}</button>${S.own ? "" : `<button data-s="skip">Skip ${esc(who()?.name || "")}</button>`}<button data-s="close">Show the result now</button></div>${tapFor()}`;
    if (S.phase === "lobby") {
      while (S.ps.length < 8) S.ps.push(blank()); // blank rows are skipped at the start
      const n = S.ps.filter(p => p.name.trim()).length;
      m = `<h3>Divers <small id="subn">${n} ready</small></h3>${S.ps.map((p, i) => `<div class="prow subrow"><span class="idx">${i + 1}</span><input class="fld" id="dn-${esc(p.id)}" data-diver="${esc(p.id)}" value="${esc(p.name)}" maxlength="14" placeholder="Player name" aria-label="Player ${i + 1}" autocomplete="off"></div>`).join("")}<p class="note">Rows left blank are skipped.</p><button class="ghost-cta" data-s="addRows" ${S.ps.length >= MAX_DIVERS ? "disabled" : ""}>Add 5 more rows</button><button class="big-cta" data-s="start" ${n > 1 && loaded ? "" : "disabled"}>${n > 1 ? "Start the dive" : "Add at least 2 players"}</button>`;
    }
    else if (S.phase === "ask" || S.phase === "rise") m = `<div class="qcard"><p class="q">${esc(S.q.q)}</p><p class="a"><span>Answer</span><b>${"ABCD"[S.q.a]}. ${esc(S.q.o[S.q.a])}</b></p></div>${ctl}`;
    else if (S.phase === "tank") m = `<h3>Grabbing tanks</h3><p class="note">In danger: <b>${names(S.risk)}</b></p>${ctl}`;
    else if (S.phase === "over") m = `<h3>${names(S.win)} ${S.win.length > 1 ? "win" : "wins"}</h3><button class="big-cta" data-s="start">Play again, same divers</button><button class="ghost-cta" data-s="lobby">Back to setup</button>`;
    else m = `<h3>${S.phase === "asked" ? `${"ABCD"[S.q.a]}. ${esc(S.q.o[S.q.a])}` : S.phase === "tanked" ? `Tank ${S.res.burst + 1} was punctured` : S.phase === "risen" ? `${"ABCD"[S.q.a]}. ${esc(S.q.o[S.q.a])}` : "To the surface"}</h3><p class="note">${S.phase === "asked" ? `Right: ${names(S.res.right)}. ${S.risk.length ? `In danger: ${names(S.risk)}.` : ""}` : S.phase === "tanked" ? `Lost air: ${names(S.res.hit)}.` : ""}</p><button class="big-cta" data-s="next">${S.phase === "asked" && S.risk.length ? "Grab the tanks" : S.phase === "riseIntro" ? "Start the climb" : S.phase === "risen" && (S.round >= RISE_Q || S.ps.some(p => p.depth <= 0)) ? "See who won" : S.phase !== "risen" && S.round >= S.rounds ? "On to the climb" : "Next question"}</button>`;
    const set = S.phase === "lobby" ? `<details class="adv"><summary>Game settings <small>already set up</small></summary><div class="setg"><label>Questions<select class="fld" data-set="rounds">${SUB_ROUNDS.map(n => `<option ${S.rounds === n ? "selected" : ""}>${n}</option>`).join("")}</select></label><label>Seconds for each person to answer<select class="fld" data-set="sec">${[10, 15, 20, 30].map(n => `<option ${S.sec === n ? "selected" : ""}>${n}</option>`).join("")}</select></label></div><p class="note">${loaded ? pool().filter(r => !used.has(hash(normKey(r[0])))).length : "Loading"} unused questions.</p><button class="ghost-cta" data-s="gen" ${genBusy ? "disabled" : ""}>${genBusy ? "Claude is writing questions" : "Get 25 new questions from Claude"}</button></details><h3>How it works</h3><p class="note">Everyone answers the same question ${S.own ? "at the same time on their own phone." : "in turn on one phone, with 3 seconds to pass it between people."} Miss one and you must grab an air tank: you're safe only if nobody else grabbed it and it wasn't punctured by the players who got it right. Lose all three breaths and you drift, but two right answers in a row bring you back. After the last question, everyone swims for the surface.</p>` : `<h3>Divers</h3>${table()}`;
    app.innerHTML = `<div class="host">${bar()}${guide()}<div class="hgrid"><div class="panel">${m}</div><div class="panel">${set}</div></div></div>`;
  }
  /* TV */
  const tanksHTML = n => Array.from({length: 3}, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("");
  const divers = hit => `<div class="divers">${S.ps.filter(p => p.name.trim()).map(p => `<div class="diver ${p.out ? "out" : ""} ${hit?.includes(p.id) ? "hit" : ""} ${!S.own && isOpen() && p.id === whoId() ? "turn" : isOpen() && (S.phase === "tank" ? S.picks : S.ans)[p.id] != null ? "in" : ""}"><b>${esc(p.name)}</b><span class="airs">${tanksHTML(p.air)}</span></div>`).join("")}</div>`;
  const water = () => `<div class="water"><div class="surf">Surface</div>${[...S.ps].sort((a, b) => a.depth - b.depth).map((p, i) => `<div class="swim" style="--d:${Math.min(1, p.depth / 120)};--x:${(i + .5) / S.ps.length}"><b>${esc(p.name)}</b><span>${p.depth} m${S.res?.moves?.[p.id] != null ? ` <em class="${S.res.moves[p.id] > 0 ? "up" : "dn"}">${S.res.moves[p.id] > 0 ? "+" : "−"}${Math.abs(S.res.moves[p.id])}</em>` : ""}</span></div>`).join("")}</div>`;
  function tv() {
    const names = ids => ids.map(id => esc(P(id)?.name || "")).join(", "), clock = isOpen() && !passing() && !S.hold ? `<span class="ledwin lclock" id="subclock"><b class="led" id="subtime">${mmss(left())}</b></span>` : "<span></span>";
    const opts = show => `<div class="opts">${S.q.o.map((o, i) => `<div class="optn ${show ? (i === S.q.a ? "yes" : "no") : ""}"><i>${"ABCD"[i]}</i>${esc(o)}</div>`).join("")}</div>`;
    const top = t => `<div class="subtop"><div class="kicker">${t}</div>${clock}<div class="kicker">${isOpen() ? S.hold ? "Paused" : S.own ? `<b class="lit-cyan">${got()} of ${need().length}</b> answered` : passing() ? `Pass the phone to <b class="lit-cyan">${esc(who()?.name || "")}</b>` : `<b class="lit-cyan">${esc(who()?.name || "")}</b> is answering` : ""}</div></div>`; let b;
    if (S.phase === "lobby") b = `<div class="hero"><div class="huge">Low Air</div><div class="sub">${S.own ? "Answer on your phone." : "One phone, passed around."} Wrong answers cost air.</div></div>${divers()}`;
    else if (S.phase === "ask") b = top(`Question ${S.round} of ${S.rounds}`) + `<div class="subq">${esc(S.q.q)}</div>${opts()}${divers()}`;
    else if (S.phase === "asked") b = top(`Question ${S.round} of ${S.rounds}`) + `<div class="subq">${esc(S.q.q)}</div>${opts(true)}${divers(S.risk)}`;
    else if (S.phase === "tank" || S.phase === "tanked") { const n = DiveRules.tanks(S.risk), done = S.phase === "tanked"; b = top(done ? "The tanks" : "Grab a tank that nobody else grabs") + `<div class="tankrow">${Array.from({length: n}, (_, i) => `<div class="bigtank ${done && S.res.burst === i ? "burst" : ""}"><div class="cyl"><i></i></div><b>${i + 1}</b><span>${done ? names(S.risk.filter(id => S.picks[id] === i)) : ""}</span></div>`).join("")}</div><div class="sub center">${done ? (S.res.hit.length ? `Lost air: <b class="lit-red">${names(S.res.hit)}</b>` : "Everyone kept their air") : `In danger: <b>${names(S.risk)}</b>`}</div>${divers(done ? S.res.hit : S.risk)}`; }
    else if (S.phase === "rise") b = top(`To the surface, ${S.round} of ${RISE_Q}`) + `<div class="subq">${esc(S.q.q)}</div>${opts()}${divers()}`;
    else if (S.phase === "riseIntro") b = top("Swim for the surface") + water();
    else if (S.phase === "risen") b = top(`${"ABCD"[S.q.a]}. ${esc(S.q.o[S.q.a])}`) + water();
    else b = `<div class="hero"><div class="kicker">First to the surface</div><div class="huge lit-gold">${names(S.win)}</div></div>${water()}`;
    const ch = S.phase !== lastPhase; lastPhase = S.phase;
    app.innerHTML = `<div class="scr"><div class="substage ${ch ? "enter" : ""}">${b}</div>${AU.on ? "" : `<button class="sound-nag">Click anywhere to turn on sound</button>`}</div>`;
    if (ch) { if (S.phase === "over") FX.confetti(); else FX.stopConfetti(); if (AU.on) ({ask: SFX.sting, rise: SFX.sting, asked: SFX.ding, tank: SFX.riser, tanked: () => S.res.hit.length ? SFX.wrong() : SFX.correct(6), riseIntro: SFX.riser, risen: SFX.whoosh, over: SFX.fanfare}[S.phase] || (() => {}))(); }
  }
  function render() { if (curView === "host") { const el = document.activeElement, id = el?.id, at = el?.selectionStart; host(); if (id?.startsWith("dn-") && $("#" + id)) { $("#" + id).focus(); try { $("#" + id).setSelectionRange(at, at); } catch {} } } else if (curView === "booth") phone(); else if (curView === "screen") tv(); }
  app.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    if (curView === "booth" && b.dataset.ph) {
      if (b.dataset.ph === "kick") { ph.kick = +b.dataset.id; return phone(); }
      if (ph.sent) return; ph.sent = true; const k = ph.k; phone();
      sendAnswer({k, id: whoId(), c: +b.dataset.id, kick: ph.kick || 0, at: now()}).then(ok => { if (!ok && ph.k === k) { ph.sent = false; toast("That didn't send. Tap it again."); phone(); } }); return;
    }
    if (curView !== "host") return;
    if (b.dataset.go) return Hub.go(b.dataset.go);
    const s = b.dataset.s; if (!s) return;
    if (s === "tap") return act("tap", b.dataset.id, +b.dataset.c, 10);
    if (s === "undo") { const u = undo.pop(); if (!u) return; const rev = S.rev; S = JSON.parse(u); S.rev = rev + 1; if (isOpen()) startTurn(); commit(); return render(); }
    if (s === "gen") return gen();
    if (s === "remove" || s === "lobby") { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Tap again"; return; } }
    act(s, s === "remove" ? b.dataset.id : false);
  });
  let typeT;
  app.addEventListener("input", e => { const p = e.target.dataset.diver && P(e.target.dataset.diver); if (!p || curView !== "host") return; p.name = e.target.value.slice(0, 14); const n = S.ps.filter(x => x.name.trim()).length, b = $('#app-sub [data-s=start]'); $("#subn").textContent = n + " ready"; b.disabled = n < 2 || !loaded; b.textContent = n > 1 ? "Start the dive" : "Add at least 2 players"; clearTimeout(typeT); typeT = setTimeout(() => { S.rev++; commit(); }, 400); });
  app.addEventListener("keydown", e => { if (e.key !== "Enter" || !e.target.dataset?.diver) return; const all = [...document.querySelectorAll("[data-diver]")]; (all[all.indexOf(e.target) + 1] || e.target).focus(); });
  app.addEventListener("change", e => { if (e.target.dataset.set) act("set", e.target.dataset.set, e.target.value); });
  async function gen() {
    if (!sampleApi) return toast("Claude isn't available in this view."); genBusy = true; render();
    try {
      const out = await sampleApi.json(`Write 25 new multiple-choice party trivia questions: one short sentence each, easy to medium, one clearly correct answer and three clearly wrong ones, each option under 24 characters. Mix pop culture, science, geography, food, sport and history. Avoid facts that change over time. Do not repeat these:\n${pool().slice(-200).map(r => r[0]).join("\n")}\nReply with only a JSON array of [question, correct, wrong, wrong, wrong].`, {modelTier: "default"});
      const have = new Set(pool().map(r => normKey(r[0]))); let n = 0;
      for (const r of Array.isArray(out) ? out : []) if (Array.isArray(r) && r.length === 5 && r.every(x => typeof x === "string" && x.trim()) && new Set(r.slice(1).map(normKey)).size === 4 && !have.has(normKey(r[0]))) { GEN.push(r.map((x, i) => x.trim().slice(0, i ? 40 : 160))); have.add(normKey(r[0])); n++; }
      lsSet("sub-gen", GEN); toast(n ? `Claude added ${n} questions.` : "Nothing usable came back. Try again.");
    } catch (e) { toast(e?.code === "rate_limited" ? "Claude is busy. Try again in a minute." : "Claude couldn't write questions just now."); }
    genBusy = false; render();
  }
  async function connect(v) {
    db = await Hub.db();
    if (v === "host") { try { sampleApi = await window.claude?.use?.("sample"); } catch {} }
    if (!db) return;
    if (v === "host") db.doc("pass/sub").onSnapshot(s => { if (!s.metadata?.fromCache) accept(s.data()); }, e => console.warn(e));
    let first = true; const live = db.doc("games/sub");
    live.onSnapshot(snap => {
      const raw = snap.data(), d = raw && sane(JSON.parse(JSON.stringify(raw)));
      if (v === "host") { if (first && snap.metadata?.fromCache) return; ref = live; if (first) { first = false; if (d && d.rev >= S.rev) { S = d; render(); } else if (S.rev) commit(); } else if (d && d.rev > S.rev && !snap.metadata?.hasPendingWrites) { S = d; render(); } }
      else if (d) { S = d; render(); }
    }, e => console.warn(e));
  }
  if (bc) bc.onmessage = e => { if (e.data?.pass) return accept(e.data.pass); const d = sane(e.data); if (Hub.view() !== "host" && d && d.rev >= S.rev) { S = d; render(); } };
  let shown = "";
  setInterval(() => {
    if (!curView || !isOpen()) return;
    if (curView === "booth") { const st = S.k + Math.max(0, phIn()); if (st !== shown) { shown = st; phone(); } const el = $("#app-sub #subtime"); if (el) el.textContent = mmss(phLeft()); return; }
    const st = S.k + passing() + (S.own ? S.ps.map(p => +!!window.Phones?.has("sub", p.id)).join("") : ""); if (st !== shown) { shown = st; render(); }
    const t = Math.min(left(), S.sec * 1000), el = $("#app-sub #subtime"); if (el) el.textContent = mmss(t); $("#subclock")?.classList.toggle("low", t <= 10000);
    if (curView !== "host" || !S.endsAt) return;
    if (now() > S.endsAt + 10000) act("resume"); // the host window was asleep or reloaded: give that diver their turn again
    else if (now() > S.endsAt + GRACE) act("skip", true); // a moment's grace for an answer still on its way
  }, 200);
  return {
    show(v) { curView = v; lastPhase = null; if (v === "host" && !loaded) { (lsGet("sub-used") || []).forEach(x => used.add(x)); GEN = lsGet("sub-gen") || []; fetch("mc.json").then(r => r.json()).then(r => { MC = r; loaded = true; render(); }).catch(() => toast("Couldn't load the questions.")); } render(); if (!connected) { connected = true; connect(v); } },
    hide() { if (curView === "host" && isOpen()) act("pause"); curView = ""; app.innerHTML = ""; FX.stopConfetti(); },
    seats: () => S.ps.filter(p => p.name.trim()).map(p => ({id: p.id, name: p.name})), lobby: () => S.phase === "lobby", addSeat, card, input,
    render, act, clock: () => isOpen() && S.endsAt && !passing() ? {key: S.k, left: left()} : null, timedOut: () => false, resume: () => !["lobby", "over"].includes(S.phase), get S() { return S; }
  };
})();
/* ================= Motion Cup: players' phones become controllers (bowling, archery, a sword duel, table tennis) ================= */
// Rules, kept free of the page so they can be tested on their own. Lane x runs -1..1 across, y 0..1 from the line to the head pin.
const MotionRules = {
  PINS: [[0, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2], [-3, 3], [-1, 3], [1, 3], [3, 3]].map(([c, r]) => [c * .12, 1 + r * .06]),
  // Frame totals for `n` frames (null until a frame can be scored), ten-pin rules with bonus rolls in the last frame.
  bowlScore(rolls, n) {
    const out = []; let i = 0, cum = 0, ok = true;
    for (let f = 0; f < n; f++) {
      const a = rolls[i], b = rolls[i + 1], c = rolls[i + 2];
      if (a === undefined) { out.push(null); ok = false; continue; }
      if (a === 10) { i += 1; if (ok && b !== undefined && c !== undefined) out.push(cum += 10 + b + c); else { out.push(null); ok = false; } continue; }
      i += 2; if (b === undefined) { out.push(null); ok = false; continue; }
      if (a + b === 10) { if (ok && c !== undefined) out.push(cum += 10 + c); else { out.push(null); ok = false; } continue; }
      if (ok) out.push(cum += a + b); else out.push(null);
    }
    return {frames: out, total: out.reduce((s, x) => x ?? s, 0), done: out[n - 1] != null};
  },
  frameDone: (fr, last) => !last ? fr[0] === 10 || fr.length === 2 : fr.length === 3 || (fr.length === 2 && fr[0] + fr[1] < 10),
  // One throw: x is where it is aimed, speed 0..1, spin -1..1 curls it late. `rnd` decides close calls, so a replay matches.
  bowlRoll({x, speed, spin}, standing, rnd) {
    const P = MotionRules.PINS, path = [], at = y => x + .6 * spin * y * y;
    for (let i = 0; i <= 24; i++) { const y = i / 20, px = at(y); path.push([+px.toFixed(3), +y.toFixed(3)]); if (Math.abs(px) > .9) return {down: [], path, gutter: true}; }
    const down = new Set();
    for (const p of standing) for (let y = 1; y <= 1.2; y += .01) if (Math.hypot(at(y) - P[p][0], y - P[p][1]) < .13) { down.add(p); break; }
    const q = [...down], push = .35 + .6 * speed;
    while (q.length) { const f = q.shift(); for (const p of standing) if (!down.has(p) && P[p][1] >= P[f][1] - .01 && Math.hypot(P[p][0] - P[f][0], P[p][1] - P[f][1]) < .27 && rnd() < push) { down.add(p); q.push(p); } }
    return {down: [...down].sort((a, b) => a - b), path, gutter: false};
  },
  arrowScore: (x, y) => { const d = Math.hypot(x, y); return d >= 1 ? 0 : 10 - Math.floor(d * 10); },
  // Weak draws drift with the wind and drop.
  arrowLand: ({x, y, power}, wind) => ({x: Math.round((x + wind * (1.2 - power)) * 1000) / 1000, y: Math.round((y + (1 - power) * .3) * 1000) / 1000}),
  // Both swing after the arrow: the right direction wins, the quicker of two right ones wins, swinging early loses.
  duelJudge(cue, a, b) {
    if (a?.foul || b?.foul) return a?.foul && b?.foul ? null : a?.foul ? "b" : "a";
    const ok = s => s && s.dir === cue, A = ok(a), B = ok(b);
    return A && B ? (a.rt <= b.rt ? "a" : "b") : A ? "a" : B ? "b" : null;
  },
  // t is when the swing peaked, T when the ball reached the paddle (both on the host's clock).
  pongHit(T, t, kind) {
    const d = t - T, q = Math.abs(d) <= 80 ? "perfect" : Math.abs(d) <= 200 ? "good" : "miss";
    return {q, angle: Math.max(-1, Math.min(1, Math.round((kind === "back" ? -d : d) / 500 * 100) / 100))};
  }
};
const MO_EVENTS = {
  bowl: {name: "Bowling", how: "Aim, hold the grip, swing your arm and let go. Twist your wrist to curl it.", who: "Everyone takes turns"},
  arch: {name: "Archery", how: "Tilt the phone to aim, hold to draw, let go to shoot. Mind the wind.", who: "Everyone takes turns"},
  duel: {name: "Sword duel", how: "When the arrow shows, swing that way. Fastest right swing lands the hit.", who: "Two at a time"},
  pong: {name: "Table tennis", how: "Swing as the ball reaches your end. Right on time aims it, late or early angles it.", who: "Two at a time"}
};
window.MOT = (() => {
  const app = $("#app-mo"), LS_MO = "mo-state-v1", R = MotionRules, ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  let curView = "", S, lastPhase = null, bc = null, raf = 0;
  try { bc = new BroadcastChannel("party-mo"); } catch {}
  const fresh = k => ({rev: k?.rev || 0, phase: "lobby", ev: k?.ev || "bowl", players: k?.players || [], pair: k?.pair || [], set: k?.set || {frames: 3, arrows: 5, duelTo: 3, pongTo: 7}, g: null, wins: k?.wins || {}});
  const sane = s => s && typeof s === "object" && Array.isArray(s.players) && MO_EVENTS[s.ev] ? {...fresh(), ...(s = window.scrub(s)), players: s.players.filter(p => p?.id && typeof p.name === "string"), ...(s.phase === "play" && !s.g ? {phase: "lobby"} : {})} : null;
  S = sane(lsGet(LS_MO)) || fresh();
  const P = id => S.players.find(p => p.id === id), nm = id => P(id)?.name || "?";
  function commit() { S.rev++; lsSet(LS_MO, S); try { bc?.postMessage(S); } catch {} window.Phones?.flush?.(); render(); }
  if (bc) bc.onmessage = e => { const d = sane(e.data); if (curView !== "host" && d && d.rev >= S.rev) { S = d; render(); } };
  addEventListener("storage", e => { if (e.key === LS_MO && curView !== "host") { const d = sane(lsGet(LS_MO)); if (d) { S = d; render(); } } });
  const rnd = () => Math.random(), key = () => uid(), wind = () => Math.round((rnd() * 1.2 - .6) * 100) / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
  /* ---------- starting an event ---------- */
  function start() {
    const ids = S.players.map(p => p.id), two = S.pair.filter(id => P(id)).slice(0, 2);
    if (["duel", "pong"].includes(S.ev)) { if (two.length < 2) { if (ids.length < 2) return toast("Two players need to join first."); S.pair = ids.slice(0, 2); return start(); } }
    else if (!ids.length) return toast("Players join by scanning the code on the TV.");
    const t = now();
    S.g = {bowl: () => ({order: ids, turn: 0, frame: 0, rolls: Object.fromEntries(ids.map(id => [id, []])), cur: [], standing: ALL, k: key(), readyAt: t, last: null}),
      arch: () => ({order: ids, turn: 0, shots: Object.fromEntries(ids.map(id => [id, []])), wind: wind(), k: key(), readyAt: t, last: null}),
      duel: () => ({a: S.pair[0], b: S.pair[1], hits: {a: 0, b: 0}, st: "ready", cue: null, cueAt: t + 2500 + rnd() * 2000, got: {}, k: key(), last: null}),
      pong: () => ({a: S.pair[0], b: S.pair[1], score: {a: 0, b: 0}, serve: "a", hitter: "a", ball: null, rally: 0, k: key(), last: null})}[S.ev]();
    S.phase = "play"; commit();
  }
  const side = (g, id) => g.a === id ? "a" : g.b === id ? "b" : null, other = s => s === "a" ? "b" : "a";
  function finish(winner) { S.phase = "over"; S.g.winner = winner || null; if (winner) S.wins[winner] = (S.wins[winner] || 0) + 1; commit(); }
  /* ---------- results of each action ---------- */
  function bowlThrow(v) {
    const g = S.g, id = g.order[g.turn], last = g.frame === S.set.frames - 1;
    const res = R.bowlRoll({x: clamp(v.x, -.85, .85), speed: clamp(v.speed, .1, 1), spin: clamp(v.spin, -1, 1)}, g.standing, rnd);
    g.rolls[id].push(res.down.length); g.cur.push(res.down.length); g.last = {...res, by: id, before: g.standing, at: now()};
    g.standing = g.standing.filter(p => !res.down.includes(p)); g.k = key(); g.readyAt = now() + 3600;
    if (R.frameDone(g.cur, last)) { g.cur = []; g.standing = ALL; if (++g.turn >= g.order.length) { g.turn = 0; if (++g.frame >= S.set.frames) { const tot = id => R.bowlScore(g.rolls[id], S.set.frames).total; return setTimeout(() => finish([...g.order].sort((a, b) => tot(b) - tot(a))[0]), 3800), commit(); } } }
    else if (last && !g.standing.length) g.standing = ALL; // a strike or spare in the last frame resets the pins
    commit();
  }
  function archShot(v) {
    const g = S.g, id = g.order[g.turn], land = R.arrowLand({x: clamp(v.x, -1.5, 1.5), y: clamp(v.y, -1.5, 1.5), power: clamp(v.power, 0, 1)}, g.wind), s = R.arrowScore(land.x, land.y);
    g.shots[id].push({...land, s}); g.last = {...land, s, by: id, at: now()}; g.k = key(); g.wind = wind(); g.readyAt = now() + 2600;
    if (++g.turn >= g.order.length) g.turn = 0;
    if (g.order.every(p => g.shots[p].length >= S.set.arrows)) { const tot = id => g.shots[id].reduce((a, x) => a + x.s, 0); setTimeout(() => finish([...g.order].sort((a, b) => tot(b) - tot(a))[0]), 2800); }
    commit();
  }
  function duelJudge() {
    const g = S.g, w = R.duelJudge(g.cue, g.got.a, g.got.b);
    g.st = "result"; g.last = {w, cue: g.cue, a: g.got.a || null, b: g.got.b || null, at: now()};
    if (w) g.hits[w]++;
    if (w && g.hits[w] >= S.set.duelTo) { commit(); return setTimeout(() => finish(g[w]), 2200); }
    g.next = now() + 2400; commit();
  }
  function pongServe(s, t) { const g = S.g, fl = 1500; g.ball = {from: s, t0: t, t1: t + fl, y0: 0, y1: (rnd() - .5) * .6}; g.hitter = other(s); g.k = key(); g.rally = 0; g.wait = false; }
  function pongPoint(win) {
    const g = S.g; g.score[win]++; g.last = {point: win, at: now()}; g.ball = null; g.k = key();
    const n = g.score.a + g.score.b; g.serve = Math.floor(n / 2) % 2 ? "b" : "a"; g.hitter = g.serve; g.wait = true;
    if (g.score[win] >= S.set.pongTo && g.score[win] - g.score[other(win)] >= 2) { commit(); return setTimeout(() => finish(g[win]), 2000); }
    commit();
  }
  /* ---------- from players' phones ---------- */
  function input(id, m) {
    if (curView !== "host" || S.phase !== "play" || !m || m.k !== S.g.k) return; const g = S.g, v = m.v && typeof m.v === "object" ? m.v : {};
    if (S.ev === "bowl" && g.order[g.turn] === id && now() >= g.readyAt && g.frame < S.set.frames) bowlThrow(v);
    else if (S.ev === "arch" && g.order[g.turn] === id && now() >= g.readyAt && g.shots[id].length < S.set.arrows) archShot(v);
    else if (S.ev === "duel") { const s = side(g, id); if (!s || g.got[s]) return;
      if (g.st === "ready" && v.foul) { g.got[s] = {foul: true}; g.cue = g.cue || "up"; return duelJudge(); }
      if (g.st === "cue" && ["left", "right", "up"].includes(v.dir)) { g.got[s] = {dir: v.dir, rt: clamp(v.rt, 0, 5000)}; if (g.got.a && g.got.b) duelJudge(); else commit(); } }
    else if (S.ev === "pong") { const s = side(g, id); if (s !== g.hitter) return; const t = clamp(v.t, now() - 5000, now() + 1000), kind = v.kind === "back" ? "back" : "fore";
      if (g.wait || !g.ball) return pongServe(s, Math.max(now(), t)), commit();
      const h = R.pongHit(g.ball.t1, t, kind); if (h.q === "miss") return pongPoint(other(s));
      const fl = Math.max(650, 1500 - g.rally * 60 - (h.q === "perfect" ? 150 : 0)); g.rally++;
      const t0 = now(); g.ball = {from: s, t0, t1: t0 + fl, y0: g.ball.y1, y1: clamp(g.ball.y1 + h.angle * .6, -.45, .45), q: h.q}; g.hitter = other(s); g.k = key(); g.last = {hit: s, q: h.q, at: now()}; commit(); }
  }
  // what each phone shows
  function card(id) {
    const w = (h, p) => ({t: "wait", h, p}), g = S.g;
    if (S.phase === "lobby") return {t: "mo", ev: "practice"};
    if (S.phase === "over") return w(g?.winner === id ? "You won" : "Event over", "Look at the TV.");
    if (S.ev === "bowl" || S.ev === "arch") {
      if (S.ev === "bowl" ? g.frame >= S.set.frames : g.order.every(p => g.shots[p].length >= S.set.arrows)) return w("That's everyone", "Look at the TV for the result.");
      const cur = g.order[g.turn]; if (cur !== id) return w(`${nm(cur)} is up`, "Watch the TV. Your phone wakes up on your turn.");
      if (now() < g.readyAt) return w("Watch the TV", "Your turn comes up in a moment.");
      return S.ev === "bowl" ? {t: "mo", ev: "bowl", k: g.k, standing: g.standing, frame: g.frame + 1, of: S.set.frames, roll: g.cur.length + 1} : {t: "mo", ev: "arch", k: g.k, wind: g.wind, n: g.shots[id].length + 1, of: S.set.arrows};
    }
    const s = side(g, id); if (!s) return w(`${nm(g.a)} vs ${nm(g.b)}`, "Watch the TV. Winner stays on.");
    if (S.ev === "duel") return {t: "mo", ev: "duel", k: g.k, st: g.got[s] ? "done" : g.st, done: !!g.got[s], cue: g.st === "cue" ? g.cue : null};
    return {t: "mo", ev: "pong", k: g.k, role: g.hitter === s ? (g.wait || !g.ball ? "serve" : "hit") : "wait", at: g.ball?.t1 || 0, me: g.score[s], them: g.score[other(s)]};
  }
  /* ---------- host clock: duel cues and table tennis misses ---------- */
  setInterval(() => {
    if (curView !== "host" || S.phase !== "play") return; const g = S.g;
    if (S.ev === "duel") {
      if (g.st === "ready" && now() >= g.cueAt) { g.st = "cue"; g.cue = ["left", "right", "up"][Math.floor(rnd() * 3)]; g.cueShown = now(); g.k = key(); commit(); }
      else if (g.st === "cue" && now() > g.cueShown + 3000) duelJudge();
      else if (g.st === "result" && g.next && now() >= g.next) { Object.assign(g, {st: "ready", cue: null, got: {}, next: 0, cueAt: now() + 1800 + rnd() * 2500, k: key()}); commit(); }
    }
    if (S.ev === "pong" && g.ball && !g.wait && now() > g.ball.t1 + 650) pongPoint(other(g.hitter)); // missed: the swing never arrived
  }, 50);
  /* ---------- host screen ---------- */
  const scoreRows = () => {
    const g = S.g; if (!g) return [];
    if (S.ev === "bowl") return g.order.map(id => [id, R.bowlScore(g.rolls[id], S.set.frames).total, R.bowlScore(g.rolls[id], S.set.frames).frames.map(x => x ?? "").join(" · ")]);
    if (S.ev === "arch") return g.order.map(id => [id, g.shots[id].reduce((a, x) => a + x.s, 0), g.shots[id].map(x => x.s).join(" · ")]);
    if (S.ev === "duel") return [[g.a, g.hits.a, "hits"], [g.b, g.hits.b, "hits"]];
    return [[g.a, g.score.a, "points"], [g.b, g.score.b, "points"]];
  };
  function guide() {
    const g = S.g, t = S.phase === "lobby" ? (S.players.length ? "Pick an event and click <b>Start</b>. Players can practise their swing on their phones meanwhile." : "Players scan the code on the TV to join. Their phones become the controllers.")
      : S.phase === "over" ? "Event over. Pick another event or play this one again."
      : ["bowl", "arch"].includes(S.ev) ? `<b>${esc(nm(g.order[g.turn]))}</b> is up. They use their own phone.`
      : `<b>${esc(nm(g.a))}</b> vs <b>${esc(nm(g.b))}</b>. ${S.ev === "duel" ? "Swing the way the arrow points." : "Swing when the ball reaches you."}`;
    return `<div class="nowbar" role="status"><span>Do this now</span><p>${t}</p></div>`;
  }
  function host() {
    const ev = MO_EVENTS[S.ev], two = ["duel", "pong"].includes(S.ev);
    const bar = `<div class="hbar"><div class="rd">Motion Cup<small>${S.phase === "lobby" ? "Setup" : esc(ev.name)}</small></div><span class="sp"></span><button class="tbtn" data-go="home">All games</button><a class="tbtn" href="${Hub.url}#screen" target="_blank" rel="noopener" style="text-decoration:none">Open TV window ↗</a>${S.phase !== "lobby" ? `<button class="tbtn danger" data-mo="lobby">Back to events</button>` : ""}</div>`;
    const players = S.players.length ? `<div class="histlist" style="max-height:none">${S.players.map(p => `<div><span>${esc(p.name)}${S.wins[p.id] ? ` <span class="badge s">${S.wins[p.id]} won</span>` : ""}</span><span>${window.Phones?.has("mo", p.id) ? "phone connected" : "no phone"} <button class="pick" data-mo="remove" data-id="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">Remove</button></span></div>`).join("")}</div>` : `<p class="note">Nobody yet. Players scan the code on the TV.</p>`;
    let m;
    if (S.phase === "lobby") {
      const sel = n => `<select class="fld" data-pair="${n}" aria-label="${n ? "Second" : "First"} player">${S.players.map(p => `<option value="${esc(p.id)}" ${(S.pair[n] || S.players[n]?.id) === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>`;
      const opt = {bowl: ["frames", "Frames", [3, 5, 10]], arch: ["arrows", "Arrows each", [3, 5, 8]], duel: ["duelTo", "Hits to win", [3, 5, 7]], pong: ["pongTo", "Points to win", [5, 7, 11]]}[S.ev];
      m = `<h3>Pick an event</h3><div class="mo-evs">${Object.entries(MO_EVENTS).map(([k, e]) => `<button class="mo-ev ${S.ev === k ? "on" : ""}" data-mo="ev" data-id="${k}" aria-pressed="${S.ev === k}"><b>${e.name}</b><span>${e.how}</span><small>${e.who}</small></button>`).join("")}</div>
        <div class="setg"><label>${opt[1]}<select class="fld" data-set="${opt[0]}">${opt[2].map(n => `<option ${S.set[opt[0]] === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>${two && S.players.length >= 2 ? `<label>Player one${sel(0)}</label><label>Player two${sel(1)}</label>` : ""}</div>
        <button class="big-cta" data-mo="start" ${S.players.length >= (two ? 2 : 1) ? "" : "disabled"}>${S.players.length >= (two ? 2 : 1) ? `Start ${ev.name.toLowerCase()}` : two ? "Two players need to join" : "Waiting for players"}</button>`;
    } else {
      const rows = scoreRows().sort((a, b) => b[1] - a[1]);
      m = `<h3>${esc(ev.name)} <small>${S.phase === "over" ? "Final" : "Live"}</small></h3><table class="ptable"><thead><tr><th>Player</th><th class="n">Score</th><th>Detail</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(nm(r[0]))}</td><td class="n">${r[1]}</td><td>${esc(r[2])}</td></tr>`).join("")}</tbody></table>
        ${S.phase === "play" && ["bowl", "arch"].includes(S.ev) ? `<button class="ghost-cta" data-mo="skip">Skip ${esc(nm(S.g.order[S.g.turn]))}'s turn</button>` : ""}
        ${S.phase === "over" ? `<button class="big-cta" data-mo="again">${two ? "Next match: winner stays on" : "Play again"}</button>` : `<button class="ghost-cta" data-mo="end">End the event now</button>`}`;
    }
    app.innerHTML = `<div class="host">${bar}${guide()}<div class="hgrid"><div class="panel">${m}</div><div class="panel"><h3>Players <small>${S.players.length} joined</small></h3>${players}<p class="note">Phones need motion turned on. On iPhone each player taps <b>Turn on motion</b> once. Anyone can use the on-screen buttons instead.</p></div></div></div>`;
  }
  app.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled || curView !== "host") return;
    if (b.dataset.go) return Hub.go(b.dataset.go);
    const a = b.dataset.mo; if (!a) return;
    if (a === "ev") { S.ev = b.dataset.id; return commit(); }
    if (a === "start") return start();
    if (a === "remove") { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Tap again"; return; } S.players = S.players.filter(p => p.id !== b.dataset.id); S.pair = S.pair.filter(id => id !== b.dataset.id); return commit(); }
    if (a === "lobby") { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Tap again"; return; } S.phase = "lobby"; S.g = null; return commit(); }
    if (a === "end") { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = "Tap again to end"; return; } const r = scoreRows().sort((x, y) => y[1] - x[1]); return finish(r[0] && r[0][1] > (r[1]?.[1] ?? -1) ? r[0][0] : null); }
    if (a === "skip") { const g = S.g; if (S.ev === "bowl") { const id = g.order[g.turn]; while (!R.frameDone(g.cur, g.frame === S.set.frames - 1)) { g.rolls[id].push(0); g.cur.push(0); } return bowlThrowSkipDone(); } else { g.shots[g.order[g.turn]].push({x: 9, y: 9, s: 0}); if (++g.turn >= g.order.length) g.turn = 0; g.k = key(); if (g.order.every(p => g.shots[p].length >= S.set.arrows)) return finish(scoreRows().sort((x, y) => y[1] - x[1])[0][0]); return commit(); } }
    if (a === "again") { if (["duel", "pong"].includes(S.ev) && S.g?.winner) { const ids = S.players.map(p => p.id), w = S.g.winner, loser = S.pair.find(id => id !== w), next = ids.filter(id => id !== w && id !== loser)[0] || loser; S.pair = [w, next]; } return start(); }
  });
  function bowlThrowSkipDone() { const g = S.g; g.cur = []; g.standing = ALL; g.k = key(); if (++g.turn >= g.order.length) { g.turn = 0; if (++g.frame >= S.set.frames) return finish(scoreRows().sort((x, y) => y[1] - x[1])[0][0]); } commit(); }
  app.addEventListener("change", e => { if (curView !== "host") return; const t = e.target; if (t.dataset.set) { S.set[t.dataset.set] = +t.value; commit(); } if (t.dataset.pair) { const p = [S.pair[0] || S.players[0]?.id, S.pair[1] || S.players[1]?.id]; p[+t.dataset.pair] = t.value; if (p[0] === p[1]) p[1 - t.dataset.pair] = S.players.find(x => x.id !== t.value)?.id; S.pair = p; commit(); } });
  /* ---------- TV: one canvas, drawn every frame from the shared state ---------- */
  let cv, cx, seen = {}, W = 0, H = 0;
  const C = {ink: "#141415", panel: "#19191b", line: "#3a3a3e", ice: "#ededed", mist: "#a1a1a6", dim: "#9c9ca2", cyan: "#86a8ff", blue: "#2b62f0", gold: "#e0b454", good: "#4cc38a", bad: "#ee5d61", tb: "#e8925a"};
  function tv() {
    const ev = MO_EVENTS[S.ev], top = S.phase === "lobby" ? `<div class="hero"><div class="kicker">Motion Cup</div><div class="huge">${esc(ev.name)}</div><div class="sub">${esc(ev.how)}</div><div class="sub"><b>${S.players.length}</b> ${S.players.length === 1 ? "player" : "players"} joined: ${S.players.map(p => esc(p.name)).join(", ") || "scan the code to join"}</div></div>`
      : `<div class="mo-top"><span class="kicker">Motion Cup · ${esc(ev.name)}</span><span id="mo-line"></span></div><canvas id="mo-cv" aria-label="${esc(ev.name)}"></canvas><div class="mo-board" id="mo-board"></div>`;
    const ch = S.phase !== lastPhase; lastPhase = S.phase;
    app.innerHTML = `<div class="scr"><div class="substage ${ch ? "enter" : ""}">${top}</div>${AU.on ? "" : `<button class="sound-nag">Click anywhere to turn on sound</button>`}</div>`;
    cv = $("#mo-cv"); cx = cv?.getContext("2d"); board();
    if (ch && S.phase === "over") FX.confetti(); else if (ch) FX.stopConfetti();
    if (cv && !raf) raf = requestAnimationFrame(draw);
  }
  function board() {
    const b = $("#mo-board"), l = $("#mo-line"); if (!b) return; const g = S.g;
    b.innerHTML = scoreRows().map(r => `<div class="${(["bowl", "arch"].includes(S.ev) && g.order[g.turn] === r[0] && S.phase === "play") ? "on" : ""}"><b>${esc(nm(r[0]))}</b><span class="num">${r[1]}</span></div>`).join("");
    if (l) l.innerHTML = S.phase === "over" ? `<b class="lit-gold">${esc(g?.winner ? nm(g.winner) + " wins" : "It's a draw")}</b>`
      : S.ev === "bowl" ? `Frame ${g.frame + 1} of ${S.set.frames} · <b class="lit-cyan">${esc(nm(g.order[g.turn]))}</b>`
      : S.ev === "arch" ? `Wind ${g.wind > 0 ? "→" : g.wind < 0 ? "←" : ""} ${Math.abs(Math.round(g.wind * 20))} · <b class="lit-cyan">${esc(nm(g.order[g.turn]))}</b>`
      : `<b class="lit-cyan">${esc(nm(g.a))}</b> vs <b class="lit-cyan">${esc(nm(g.b))}</b>`;
  }
  function size() { if (!cv) return; const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(r.width * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); } W = cv.width; H = cv.height; cx.setTransform(1, 0, 0, 1, 0, 0); }
  const ease = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
  function sfx(tag, f) { if (seen[tag]) return; seen[tag] = 1; if (AU.on) f(); }
  function draw() {
    raf = 0; if (curView !== "screen" || !cv?.isConnected || S.phase === "lobby") return; size(); cx.clearRect(0, 0, W, H);
    try { ({bowl: drawBowl, arch: drawArch, duel: drawDuel, pong: drawPong})[S.ev](); } catch (e) { console.error(e); }
    raf = requestAnimationFrame(draw);
  }
  function drawBowl() {
    const g = S.g, L = g.last, t = L ? (now() - L.at) / 1000 : 9, lw = Math.min(W * .5, H * .95);
    const X = (x, y) => W / 2 + x * lw / 2 * (1 - y * .55), Y = y => H * .94 - y * H * .78;  // a lane in perspective, far end at the top
    cx.fillStyle = "#2a2622"; cx.beginPath(); cx.moveTo(X(-1.1, 0), Y(0)); cx.lineTo(X(1.1, 0), Y(0)); cx.lineTo(X(1.1, 1.25), Y(1.25)); cx.lineTo(X(-1.1, 1.25), Y(1.25)); cx.fill();
    cx.fillStyle = "#c9a26a"; cx.beginPath(); cx.moveTo(X(-.9, 0), Y(0)); cx.lineTo(X(.9, 0), Y(0)); cx.lineTo(X(.9, 1.25), Y(1.25)); cx.lineTo(X(-.9, 1.25), Y(1.25)); cx.fill();
    cx.strokeStyle = "#0003"; cx.lineWidth = 1; for (let i = -8; i <= 8; i += 2) { cx.beginPath(); cx.moveTo(X(i / 10, 0), Y(0)); cx.lineTo(X(i / 10, 1.25), Y(1.25)); cx.stroke(); }
    cx.fillStyle = "#2b62f0aa"; for (const a of [-.4, -.2, 0, .2, .4]) { const y = .3; cx.beginPath(); cx.moveTo(X(a, y + .03), Y(y + .03)); cx.lineTo(X(a - .03, y), Y(y)); cx.lineTo(X(a + .03, y), Y(y)); cx.fill(); }
    const roll = L && t < 3.4, k = roll ? ease(t / 2.2) : 1, up = roll ? (L.before || ALL) : g.standing;
    const fallen = p => L && roll && L.down.includes(p) && t > 1.9 + .06 * p;
    for (const p of [...up].sort((a, b) => R.PINS[b][1] - R.PINS[a][1])) {
      const [px, py] = R.PINS[p], x = X(px, py), y = Y(py), s = lw * .045 * (1 - py * .45), f = fallen(p) ? Math.min(1, (t - 1.9 - .06 * p) * 3) : 0;
      cx.save(); cx.translate(x, y); cx.rotate(f * (px >= 0 ? 1.3 : -1.3)); cx.globalAlpha = 1 - f * .6;
      cx.fillStyle = "#f4f4f2"; cx.beginPath(); cx.ellipse(0, -s * 1.6, s * .55, s * 1.6, 0, 0, Math.PI * 2); cx.fill(); cx.fillStyle = C.bad; cx.fillRect(-s * .5, -s * 2.4, s, s * .25); cx.restore();
    }
    if (roll) { const path = L.path, i = Math.min(path.length - 1, Math.floor(k * (path.length - 1))), [bx, by] = path[i], r = lw * .07 * (1 - by * .5);
      cx.fillStyle = "#0006"; cx.beginPath(); cx.ellipse(X(bx, by), Y(by) + r * .7, r, r * .35, 0, 0, Math.PI * 2); cx.fill();
      const gr = cx.createRadialGradient(X(bx, by) - r * .3, Y(by) - r * .3, r * .1, X(bx, by), Y(by), r); gr.addColorStop(0, "#6d8cff"); gr.addColorStop(1, "#1a2c7a"); cx.fillStyle = gr; cx.beginPath(); cx.arc(X(bx, by), Y(by), r, 0, Math.PI * 2); cx.fill();
      if (k > .82) sfx("roll" + L.at, () => SFX.thump()); }
    if (L && t > 2.2 && t < 3.6) { const n = L.down.length, txt = L.gutter ? "Gutter" : n === (L.before || ALL).length && (L.before || ALL).length === 10 ? "Strike" : n === (L.before || ALL).length ? "Spare" : `${n} down`;
      cx.font = `600 ${Math.round(H * .09)}px "Instrument Sans"`; cx.textAlign = "center"; cx.fillStyle = n === (L.before || ALL).length && !L.gutter ? C.gold : C.ice; cx.fillText(txt, W / 2, H * .5);
      sfx("res" + L.at, () => n >= 9 ? SFX.bank() : n ? SFX.correct(Math.min(6, n)) : SFX.strike()); }
  }
  function drawArch() {
    const g = S.g, L = g.last, r = Math.min(W, H) * .38, cx0 = W / 2, cy0 = H * .5;
    const rings = [["#f4f4f2", "#cfcfcb"], ["#2a2a2e", "#3a3a3e"], [C.blue, "#4a7cff"], [C.bad, "#ff8a8d"], [C.gold, "#ffd98a"]];
    for (let i = 10; i >= 1; i--) { cx.fillStyle = rings[Math.floor((10 - i) / 2)][i % 2]; cx.beginPath(); cx.arc(cx0, cy0, r * i / 10, 0, Math.PI * 2); cx.fill(); }
    cx.strokeStyle = "#0004"; cx.lineWidth = 1; for (let i = 1; i <= 10; i++) { cx.beginPath(); cx.arc(cx0, cy0, r * i / 10, 0, Math.PI * 2); cx.stroke(); }
    const t = L ? (now() - L.at) / 1000 : 9;
    for (const id of g.order) g.shots[id].forEach((s, i) => { if (s.x > 5 || (L && s === g.shots[L.by].at(-1) && L.by === id && t < .9)) return; const x = cx0 + s.x * r, y = cy0 + s.y * r; cx.fillStyle = id === L?.by && i === g.shots[id].length - 1 ? C.cyan : "#141415"; cx.beginPath(); cx.arc(x, y, r * .03, 0, Math.PI * 2); cx.fill(); cx.strokeStyle = C.ice; cx.lineWidth = 2; cx.stroke(); });
    if (L && t < .9) { const k = ease(t / .9), sx = cx0 + L.x * r * k, sy = cy0 + H * .5 * (1 - k) + L.y * r * k, sz = r * (.2 - .17 * k); cx.strokeStyle = C.ice; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(sx, sy); cx.lineTo(sx, sy + sz); cx.stroke(); }
    if (L && t >= .9 && t < 2.6) { sfx("hit" + L.at, () => L.s >= 9 ? SFX.bank() : L.s ? SFX.ding() : SFX.strike()); cx.font = `600 ${Math.round(H * .1)}px "Instrument Sans"`; cx.textAlign = "center"; cx.fillStyle = L.s >= 9 ? C.gold : C.ice; cx.fillText(L.s ? `${L.s}` : "Miss", cx0 + r * 1.6, cy0); }
    const wd = g.wind; cx.strokeStyle = C.cyan; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(cx0 - r * 1.6, H * .12); cx.lineTo(cx0 - r * 1.6 + wd * r, H * .12); cx.stroke(); cx.fillStyle = C.mist; cx.font = `500 ${Math.round(H * .035)}px "Instrument Sans"`; cx.textAlign = "center"; cx.fillText("Wind", cx0 - r * 1.6 + wd * r / 2, H * .08);
  }
  function drawDuel() {
    const g = S.g, L = g.last, t = L ? (now() - L.at) / 1000 : 9, gy = H * .8, push = s => (g.hits[s] / S.set.duelTo) * W * .18;
    cx.fillStyle = C.panel; cx.fillRect(W * .12, gy, W * .76, H * .05); cx.fillStyle = C.line; cx.fillRect(W * .12, gy, W * .76, 3);
    const fig = (x, dir, col, hit, swing) => { const h = H * .34, rk = hit ? Math.sin(Math.min(1, t * 3) * Math.PI) * .25 * -dir : 0; cx.save(); cx.translate(x, gy); cx.rotate(rk);
      cx.strokeStyle = col; cx.lineWidth = H * .018; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(0, -h * .6); cx.stroke(); cx.beginPath(); cx.arc(0, -h * .72, h * .1, 0, Math.PI * 2); cx.fillStyle = col; cx.fill();
      const a = swing ? -.2 : -1.1; cx.strokeStyle = C.ice; cx.lineWidth = H * .01; cx.beginPath(); cx.moveTo(dir * h * .08, -h * .45); cx.lineTo(dir * h * .08 + dir * Math.cos(a) * h * .55, -h * .45 + Math.sin(a) * h * .55); cx.stroke(); cx.restore(); };
    const res = g.st === "result" && L, xa = W * .36 - push("b"), xb = W * .64 + push("a");
    fig(xa, 1, C.cyan, res && L.w === "b", res && L.w === "a"); fig(xb, -1, C.tb, res && L.w === "a", res && L.w === "b");
    cx.textAlign = "center"; cx.font = `600 ${Math.round(H * .045)}px "Instrument Sans"`; cx.fillStyle = C.cyan; cx.fillText(nm(g.a), xa, gy + H * .12); cx.fillStyle = C.tb; cx.fillText(nm(g.b), xb, gy + H * .12);
    cx.font = `600 ${Math.round(H * .14)}px "Instrument Sans"`; cx.fillStyle = C.ice;
    if (g.st === "ready") cx.fillText("Ready", W / 2, H * .3);
    if (g.st === "cue") { sfx("cue" + g.k, () => SFX.beep?.(3)); cx.fillStyle = C.gold; cx.font = `600 ${Math.round(H * .3)}px "Instrument Sans"`; cx.fillText({left: "←", right: "→", up: "↑"}[g.cue], W / 2, H * .38); }
    if (res && t < 2.4) { sfx("duel" + L.at, () => L.w ? SFX.strike() : SFX.whoosh()); cx.font = `600 ${Math.round(H * .08)}px "Instrument Sans"`; cx.fillStyle = L.w ? C.gold : C.mist;
      const why = s => L[s]?.foul ? "swung too early" : !L[s] ? "didn't swing" : L[s].dir !== L.cue ? "swung the wrong way" : `${L[s].rt} ms`;
      cx.fillText(L.w ? `${nm(g[L.w])} lands it` : "Nobody lands it", W / 2, H * .22); cx.font = `500 ${Math.round(H * .04)}px "Instrument Sans"`; cx.fillStyle = C.mist; cx.fillText(`${nm(g.a)}: ${why("a")}  ·  ${nm(g.b)}: ${why("b")}`, W / 2, H * .3); }
  }
  // Table tennis in 3D: a camera behind player one looks down the table. World units are metres; the table is 2.74 long, 1.525 wide, 0.76 high.
  function drawPong() {
    const g = S.g, T = now(), TL = 2.74, TW = 1.525, TH = .76, f = H * 1.7, p = .45, cam = {x: 0, y: 2.4, z: -3.6}, cp = Math.cos(p), sp = Math.sin(p);
    const pr = (x, y, z) => { const dy = y - cam.y, dz = z - cam.z, yc = dy * cp + dz * sp, zc = dz * cp - dy * sp; return [W / 2 + (x - cam.x) * f / zc, H * .67 - yc * f / zc, f / zc]; };
    const poly = (pts, fill, stroke, lw) => { cx.beginPath(); pts.forEach((q, i) => { const [a, b] = pr(...q); i ? cx.lineTo(a, b) : cx.moveTo(a, b); }); cx.closePath(); if (fill) { cx.fillStyle = fill; cx.fill(); } if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = lw || 2; cx.stroke(); } };
    // floor: a lit circle on a dark arena
    const [fx, fy, fs] = pr(0, 0, TL / 2), gl = cx.createRadialGradient(fx, fy, 0, fx, fy, fs * 4.2); gl.addColorStop(0, "#2a3346"); gl.addColorStop(1, C.ink); cx.fillStyle = gl; cx.fillRect(0, 0, W, H);
    poly([[-4, 0, -1.6], [4, 0, -1.6], [4, 0, 4.6], [-4, 0, 4.6]], null, "#ffffff10", 1);
    const ball = g.ball, raw = ball ? (T - ball.t0) / (ball.t1 - ball.t0) : 0, k = ball ? Math.max(0, Math.min(1.15, raw <= 1 ? raw : 1 + Math.max(0, T - ball.t1 - 250) / (ball.t1 - ball.t0))) : 0; // waits at the paddle for a swing that is still travelling
    const za = -.35, zb = TL + .35, pos = () => { const from = ball.from === "a" ? za : zb, to = ball.from === "a" ? zb : za, z = from + (to - from) * k, x = (ball.y0 + (ball.y1 - ball.y0) * k) * TW * 1.4;
      const bk = .72, h = k < bk ? .3 * (1 - k / bk) + .42 * Math.sin(Math.PI * k / bk) * .6 : .34 * Math.sin(Math.PI * Math.min(1, (k - bk) / (1 - bk + .3)));  // one bounce on the far side, then up to the paddle
      return [x, TH + Math.max(0, h), z]; };
    const behind = ball && (ball.from === "a" ? k > .5 : k < .5); // ball on the far half draws before the net
    const drawBall = () => { if (!ball) return; const [x, y, z] = pos(), [sx, sy, ss] = pr(x, TH, z), [bx, by, bs] = pr(x, y, z); cx.fillStyle = "#0008"; cx.beginPath(); cx.ellipse(sx, sy, ss * .03, ss * .012, 0, 0, Math.PI * 2); cx.fill();
      const gr = cx.createRadialGradient(bx - bs * .008, by - bs * .008, bs * .003, bx, by, bs * .022); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#d9d9d4"); cx.fillStyle = gr; cx.beginPath(); cx.arc(bx, by, Math.max(3, bs * .022), 0, Math.PI * 2); cx.fill(); };
    const L = g.last, swingOf = s => L?.hit === s && T - L.at < 350 ? Math.sin((T - L.at) / 350 * Math.PI) : 0;
    // A player: legs, torso, head, and a paddle arm that winds up as the ball comes in, then follows through on the hit.
    const pose = s => { const age = L?.hit === s ? T - L.at : 1e9; if (age < 500) return age < 160 ? -1 + 2.4 * ease(age / 160) : 1.4 - 1.1 * ease((age - 160) / 340);
      if (ball && g.hitter === s) return k > .55 ? -Math.min(1, (k - .55) / .4) : .3; return .3 + Math.sin(T / 400) * .05; };
    let off = null;
    const player = (s, z, near) => { // the near player is drawn whole on its own layer, then faded, so overlapping limbs don't darken
      if (near) { off ||= document.createElement("canvas"); if (off.width !== W || off.height !== H) { off.width = W; off.height = H; } const real = cx; cx = off.getContext("2d"); cx.clearRect(0, 0, W, H); try { body(s, z, near); } finally { cx = real; } cx.globalAlpha = .5; cx.drawImage(off, 0, 0); cx.globalAlpha = 1; }
      else body(s, z, near);
    };
    const body = (s, z, near) => {
      const col = s === "a" ? C.cyan : C.tb, dark = s === "a" ? "#4f6fc4" : "#b8653a", dz = near ? 1 : -1, side = near ? 1 : -1;
      const x = (near ? -.7 : 0) + (ball && g.hitter === s ? Math.max(-.5, Math.min(.5, pos()[0])) * .7 : 0), bob = Math.sin(T / 260 + (near ? 0 : 2)) * .012, a = pose(s);
      const J = (dx, y, dzz = 0) => pr(x + dx, y + bob, z + dzz * dz), seg = (p, q, w, c) => { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.moveTo(p[0], p[1]); cx.lineTo(q[0], q[1]); cx.stroke(); };
      const sc = J(0, 1)[2]; cx.lineCap = "round"; cx.lineJoin = "round";
      // shadow
      const [shx, shy] = pr(x, 0, z); cx.fillStyle = "#0006"; cx.beginPath(); cx.ellipse(shx, shy, sc * .3, sc * .07, 0, 0, Math.PI * 2); cx.fill();
      // legs, knees bent a little toward the table
      for (const lx of [-.13, .13]) { const hip = J(lx * .6, .92), knee = J(lx * .9, .5, .08), foot = J(lx, .02, .02); seg(hip, knee, sc * .085, dark); seg(knee, foot, sc * .075, dark); const [fx2, fy2] = foot; cx.fillStyle = "#e6e6e3"; cx.beginPath(); cx.ellipse(fx2, fy2, sc * .06, sc * .03, 0, 0, Math.PI * 2); cx.fill(); }
      // torso: a rounded block from hips to shoulders, shaded on one side
      const hipL = J(-.15, .92), hipR = J(.15, .92), shL = J(-.21, 1.4), shR = J(.21, 1.4);
      const tg = cx.createLinearGradient(shL[0], 0, shR[0], 0); tg.addColorStop(0, near ? dark : col); tg.addColorStop(1, near ? col : dark); cx.fillStyle = tg;
      cx.beginPath(); cx.moveTo(hipL[0], hipL[1]); cx.lineTo(shL[0], shL[1]); cx.quadraticCurveTo((shL[0] + shR[0]) / 2, shL[1] - sc * .06, shR[0], shR[1]); cx.lineTo(hipR[0], hipR[1]); cx.closePath(); cx.fill();
      // free arm
      seg(J(-.2 * side, 1.38), J(-.3 * side, 1.08, .12), sc * .06, dark);
      // head and neck
      const neck = J(0, 1.47), head = J(0, 1.62); seg(neck, J(0, 1.4), sc * .06, "#cfcfcb");
      const hg = cx.createRadialGradient(head[0] - sc * .03, head[1] - sc * .03, sc * .01, head[0], head[1], sc * .11); hg.addColorStop(0, "#f4f4f2"); hg.addColorStop(1, "#b9b9b4"); cx.fillStyle = hg; cx.beginPath(); cx.arc(head[0], head[1], sc * .1, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = col; cx.beginPath(); cx.arc(head[0], head[1] - sc * .02, sc * .1, Math.PI, 0); cx.fill(); // a cap in the team colour
      // paddle arm swings around the shoulder, from behind (-1) to across the body (+1.4)
      const sh = [.2 * side, 1.38], ang = a * 1.1, hand = [sh[0] + Math.cos(ang) * .42 * side, 1.18 + a * .05, Math.sin(ang) * .42 + .12], elbow = [(sh[0] + hand[0]) / 2 + .06 * side, 1.2, hand[2] * .5];
      const S0 = J(sh[0], sh[1]), E0 = J(elbow[0], elbow[1], elbow[2]), H0 = J(hand[0], hand[1], hand[2]); seg(S0, E0, sc * .065, col); seg(E0, H0, sc * .055, col);
      const P0 = J(hand[0] + Math.cos(ang) * .1 * side, hand[1] + .08, hand[2] + Math.sin(ang) * .1); seg(H0, P0, sc * .03, "#7a5a3a");
      cx.fillStyle = "#c9363b"; cx.beginPath(); cx.ellipse(P0[0], P0[1], sc * .075, sc * .09, ang * side * .6, 0, Math.PI * 2); cx.fill(); cx.strokeStyle = "#0004"; cx.lineWidth = 1.5; cx.stroke();
      cx.globalAlpha = 1;
    };
    player("b", TL + .6, false); // far player first, so the table hides their legs
    // table: legs, side, top, lines
    for (const [x, z] of [[-.65, .3], [.65, .3], [-.65, 2.44], [.65, 2.44]]) poly([[x - .03, 0, z], [x + .03, 0, z], [x + .03, TH, z], [x - .03, TH, z]], "#0b0f18");
    poly([[-TW / 2, TH - .05, 0], [TW / 2, TH - .05, 0], [TW / 2, TH, 0], [-TW / 2, TH, 0]], "#0f2a55");
    poly([[-TW / 2, TH, 0], [TW / 2, TH, 0], [TW / 2, TH, TL], [-TW / 2, TH, TL]], "#1f4f9e", "#ededed", 3);
    poly([[0, TH, 0], [0, TH, TL]], null, "#ededed99", 1.5);
    if (behind) drawBall();
    poly([[-TW / 2 - .15, TH, TL / 2], [TW / 2 + .15, TH, TL / 2], [TW / 2 + .15, TH + .15, TL / 2], [-TW / 2 - .15, TH + .15, TL / 2]], "#ededed2e", "#ededed", 2);
    if (!behind) drawBall();
    player("a", -.6, true);
    if (ball && k > .7) sfx("bounce" + g.k, () => SFX.flip());
    cx.textAlign = "center"; cx.fillStyle = C.ice; cx.font = `600 ${Math.round(H * .055)}px "Instrument Sans"`;
    if (!ball) cx.fillText(`${nm(g[g.serve])} serves: swing to start`, W / 2, H * .1);
    if (L?.point && T - L.at < 1600) { sfx("pt" + L.at, () => SFX.wrong()); cx.font = `600 ${Math.round(H * .09)}px "Instrument Sans"`; cx.fillStyle = C.gold; cx.fillText(`Point ${nm(g[L.point])}`, W * .66, H * .86); }
    if (L?.hit && T - L.at < 400) sfx("hit" + L.at, () => SFX.thump());
    if (L?.q === "perfect" && L.hit && T - L.at < 900) { cx.font = `600 ${Math.round(H * .05)}px "Instrument Sans"`; cx.fillStyle = C.gold; cx.fillText("Perfect", W * .66, H * .86); }
  }
  function render() { if (curView === "host") host(); else if (curView === "screen") tv(); }
  return {
    show(v) { curView = v; lastPhase = null; seen = {}; render(); },
    hide() { curView = ""; app.innerHTML = ""; FX.stopConfetti(); },
    render, get S() { return S; },
    seats: () => S.players.map(p => ({id: p.id, name: p.name})), lobby: () => S.phase === "lobby",
    addSeat: name => { if (S.players.length >= 24) return null; const p = {id: uid(), name}; S.players.push(p); commit(); return p.id; }, card, input,
    clock: () => null, timedOut: () => false, resume: () => S.phase === "play"
  };
})();
/* ================= the shell: picks the view, the game, and runs the countdown ================= */
const GAMES = {
  ll: {name: "Loosest Link", mod: () => window.LL, how: "A quiz with a chain of points. Vote someone out each round.", who: "4 to 15 players, or two teams", phones: "One phone, passed around to vote"},
  links: {name: "Missing Links", mod: () => window.GN, how: "Find the words joining the top of a ladder to the bottom.", who: "Two teams", phones: "No phone needed"},
  hive: {name: "Hive Mind", mod: () => window.HIVE, how: "Guess the most popular answers before three strikes.", who: "Two teams", phones: "No phone needed"},
  sub: {name: "Low Air", mod: () => window.SUB, how: "Divers answer trivia. Wrong answers cost air. Race to the surface.", who: "2 to 20 players", phones: "One phone, passed around"}
};
if (window.MOT) GAMES.mo = {name: "Motion Cup", mod: () => window.MOT, how: "Phones become controllers: bowling, archery, a sword duel and table tennis.", who: "1 to 24 players", phones: "Everyone's phone is the controller"};
if (window.Phones) { GAMES.ll.phones = "Everyone votes on their own phone"; GAMES.sub.phones = "Everyone answers on their own phone"; }
window.Hub = (() => {
  const app = $("#app-hub"), LS_PTR = "party-ptr", VIEWS = ["host", "screen", "booth"];
  const url = SITE(); // a copy of this app changes only this link
  let view = "", ptr = lsGet(LS_PTR) || {g: null, rev: 0}, cur = null, ref = null, ready = false, dbP = null, home = true, bc = null;
  try { bc = new BroadcastChannel("party-hub"); } catch {}
  const db = () => dbP ||= (async () => { try { const u = await window.claude?.use?.("user"); return u && await u.isOwner() ? await window.claude.use("db") : null; } catch { return null; } })(); // only the owner has saved data; everyone else plays in their own browser
  function save() { ptr.rev = (ptr.rev || 0) + 1; lsSet(LS_PTR, ptr); try { bc?.postMessage({ptr}); } catch {} ref?.set({...ptr}).catch(e => console.warn(e)); }
  const game = () => view === "host" ? (home ? null : ptr.g) : view === "booth" ? (["ll", "sub"].includes(ptr.g) ? ptr.g : null) : ptr.g;
  function apply() { // put the right game on this window, without a reload so sound and full screen survive
    const g = game(), m = GAMES[g]?.mod() || null;
    if (m !== cur) { cur?.hide(); cur = m; app.innerHTML = ""; m?.show(view); } else m?.render();
    if (!m) draw(); tvJoin();
  }
  const tvJoin = () => window.Phones?.tvJoin(view === "screen" && (!cur || !!cur.lobby?.()));
  function go(v) {
    if (v === "home") { if (view === "host") { home = true; ptr.g = null; save(); } return apply(); }
    if (VIEWS.includes(v)) start(v);
  }
  function start(v) {
    if (view && v !== view) { try { sessionStorage.setItem("party-view", v); } catch {} location.reload(); return; }
    view = v; try { sessionStorage.setItem("party-view", v); } catch {} try { location.hash = v; } catch {}
    document.title = {host: "Game Night host", screen: "Game Night TV", booth: "Game Night phone"}[v] || "Game Night";
    apply(); connect(); if (v === "host") window.Phones?.start();
  }
  async function connect() {
    const d = await db();
    if (!d) { ready = true; apply(); return; }
    const doc = d.doc("games/current"); let first = true;
    doc.onSnapshot(s => {
      const r = s.data(), p = r && {g: GAMES[r.g] ? r.g : null, rev: +r.rev || 0};
      if (view === "host") {
        if (first && s.metadata?.fromCache) return; ref = doc;
        if (first) { first = false; if (p && p.rev >= (ptr.rev || 0)) ptr = p; ready = true; apply(); }
        else if (p && p.rev > ptr.rev && !s.metadata?.hasPendingWrites) { ptr = p; if (!home) apply(); }
      } else if (p && p.rev >= (ptr.rev || 0)) { const ch = p.g !== ptr.g; ptr = p; if (ch) apply(); }
    }, e => console.warn(e));
  }
  const local = p => { if (view === "host" || !p || (p.rev || 0) < (ptr.rev || 0)) return; const ch = p.g !== ptr.g; ptr = p; if (ch) apply(); };
  if (bc) bc.onmessage = e => local(e.data?.ptr);
  addEventListener("storage", e => { if (e.key === LS_PTR) local(lsGet(LS_PTR)); if (e.key === "party-tv" && view === "host" && !cur) tvDot(); });
  /* is a TV window open in this browser, and can it make sound? */
  const tv = () => { const t = lsGet("party-tv"); return t && now() - t.at < 3000 ? t : null; };
  const tvText = () => { const t = tv(); return !t ? ["", "No TV window open on this computer"] : t.sound ? ["ok", "TV window open, sound on"] : ["warn", "TV window open. Click once inside it to turn on sound"]; };
  function tvDot() { const e = $("#tvdot"), [c, t] = tvText(); if (e && e.textContent !== t) { e.className = "chip " + (c === "ok" ? "live" : c); e.innerHTML = `<i></i>${t}`; } }
  function draw() {
    if (view === "host") {
      app.innerHTML = `<div class="host home"><div class="hbar"><div class="rd">Game Night<small>Host</small></div><span class="sp"></span><span id="tvdot" class="chip"></span></div>
        <div class="steps"><section class="panel"><h3>1. Set up the TV</h3><p class="note">Connect your TV as an extra display. Open the TV window, drag it onto the TV, make it full screen, then click it once for sound.</p><a class="big-cta" href="${url}#screen" target="_blank" rel="noopener">Open TV window</a></section>
        ${window.Phones ? `<section class="panel"><h3>2. Players join <small>for Loosest Link votes and Low Air</small></h3><div class="joinrow">${Phones.qrPanel()}<p class="note">Everyone scans this with their phone camera, or goes to <b>${esc(playShort())}</b> and types <b class="roomcode">${esc(Phones.code())}</b>. The TV shows both. No app, no account.</p></div></section>` : `<section class="panel"><h3>2. Set up your phone <small>for Loosest Link votes and Low Air</small></h3><p class="note">On your own phone, open this same link signed in to the same Claude account and tap <b>Pass-around phone</b>. That one phone goes round the room. Nobody else needs Claude.</p><p class="note"><b>Lock it first.</b> It's signed in as you, so turn on Guided Access (iPhone) or app pinning (Android) before you hand it over.</p></section>`}</div>
        <h2 class="pickh">3. Pick a game</h2><div class="gamelist">${Object.entries(GAMES).map(([k, g]) => { const r = g.mod().resume(), on = !!r; return `<button class="gamecard" data-g="${k}"><b>${g.name}</b><span>${g.how}</span><small>${g.who}</small><small>${g.phones}</small>${on ? `<em>Carry on your game</em>` : `<em>Play</em>`}</button>`; }).join("")}</div></div>`;
      $("#tvdot").textContent = ""; tvDot();
    } else if (view === "screen") app.innerHTML = `<div class="scr"><div class="substage"><div class="hero"><div class="huge">Game <span class="lit-cyan">Night</span></div><div class="sub">The host is picking a game</div></div></div>${AU.on ? "" : `<button class="sound-nag">Click anywhere to turn on sound</button>`}</div>`;
    else if (view === "booth") app.innerHTML = `<div class="booth"><div class="bhead"><b>Game Night</b></div><div class="panel"><h2>${ptr.g ? "No phone needed" : "Ready"}</h2><p class="note">${ptr.g ? "This game is played out loud." : "Keep this page open. It changes by itself when the host starts a game."}</p></div></div>`;
    else if (!view) app.innerHTML = `<div class="land"><div class="land-in"><div class="land-top"><div><div class="mark"><span>Game Night</span></div><div class="word">Four party games, one host, one TV</div><p class="lede">One person hosts from a laptop while everyone watches the TV. What is this screen for?</p></div><div class="land-lad" aria-hidden="true">${["GAME", "NIGHT"].map(w => `<div class="wrow fixed">${[...w].map(c => `<span class="tl on">${c}</span>`).join("")}</div>`).join("")}</div></div><div class="doors"><button class="door" data-v="host"><h2>I'm the host</h2><p>Run the games from this laptop or iPad.</p></button><button class="door" data-v="screen"><h2>This is the TV</h2><p>Show the games to everyone.</p></button>${window.Phones ? "" : `<button class="door" data-v="booth"><h2>Pass-around phone</h2><p>One phone for the whole room, signed in as the host.</p></button>`}</div><p class="note">If someone shared this link with you and you want to host, keep your host and TV windows in the same browser. Your games stay in it, ${window.Phones ? `and nothing needs an account.</p><p class="note">Players don't use this page. On their phones they go to <b>${esc(playShort())}</b> and type the code shown on the TV.` : "and anything Claude writes uses your own account."}</p></div></div>`;
  }
  app.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (VIEWS.includes(b.dataset.v)) return start(b.dataset.v);
    if (b.dataset.g) { home = false; ptr.g = b.dataset.g; save(); apply(); }
  });
  /* sound: any click unlocks it, on the TV and on the host */
  addEventListener("click", () => { if (!["host", "screen"].includes(view) || AU.ctx) return; if (audioInit()) { AU.on = true; AU.ctx.resume?.(); if (view === "screen") { SFX.correct(4); cur ? cur.render() : draw(); } } }, true);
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
  let beat = 0;
  setInterval(() => {
    if (now() - beat > 800) { beat = now(); if (view === "screen") tvJoin(), lsSet("party-tv", {at: beat, sound: AU.on}); else if (view === "host" && !cur) tvDot(); }
    if (!cur || (view !== "screen" && view !== "host")) return;
    if (view === "host" && tv()?.sound) return; // the TV is already making the noise
    Countdown.step(cur.clock(), cur.timedOut(), s => { if (AU.on) SFX.beep(s); }, () => { if (AU.on) SFX.alarm(); });
  }, 100);
  addEventListener("error", e => { try { toast("Problem: " + String(e.message || "unknown").slice(0, 120)); } catch {} });
  addEventListener("hashchange", () => { const h = location.hash.slice(1); if (VIEWS.includes(h) && h !== view) start(h); });
  return { url, go, start, view: () => view, game, mod: () => cur, pick: () => ptr.g, ready: () => ready, db, Countdown, render: () => { cur ? cur.render() : draw(); },
    boot() { if (window.Phones && ON_PLAY) return joinHash() ? Play.start(joinHash()) : Play.enter(location.hash.slice(1)); if (window.Phones && (joinHash() || /^#play/.test(location.hash))) return location.replace(playURL() + (joinHash() ? location.hash : "")); const h = location.hash.slice(1); let s = ""; try { s = sessionStorage.getItem("party-view") || ""; } catch {} const v = h === "vote" ? "booth" : VIEWS.includes(h) ? h : VIEWS.includes(s) ? s : ""; if (v) start(v); else draw(); } };
})();
Hub.boot();
})();
