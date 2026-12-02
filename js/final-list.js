/* LO_Review — 최종과제 제출 현황
 * final_projects 시트의 제출자·팀원·제출 시각·파일 이름을 수강생 모두에게 보여 주고,
 * 제출된 PDF를 누구나(비밀번호를 아는 수강생) 보거나 내려받을 수 있게 한다.
 * 업로드 때 드라이브 파일을 '링크가 있는 모든 사용자 보기'로 공유한다(apps-script/Code.gs uploadPdf).
 */
(function () {
  'use strict';
  var PL = window.PL;
  if (!PL) return;

  function esc(v) { return PL.esc(v === null || v === undefined ? '' : v); }

  function sizeLabel(bytes) {
    var n = Number(bytes);
    if (!n) return '';
    return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function driveId(ref) {
    var s = String(ref || '').trim();
    return s && !/^(https?:|data:)/i.test(s) ? s : '';
  }

  function viewHref(ref) {
    var id = driveId(ref), s = String(ref || '').trim();
    if (id) return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
    return s;
  }

  function downloadHref(ref) {
    var id = driveId(ref), s = String(ref || '').trim();
    if (id) return 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id);
    return s;
  }

  function sorted(rows) {
    return (rows || []).slice().sort(function (a, b) {
      return Number(b.created_at || 0) - Number(a.created_at || 0);
    });
  }

  function html(rows) {
    var list = sorted(rows);
    if (!list.length) return '<p class="final-list-empty">아직 제출된 최종과제가 없습니다.</p>';
    var head = '<tr><th scope="col">제출 시각</th><th scope="col">제출자</th><th scope="col">팀원</th><th scope="col">파일</th></tr>';
    var body = list.map(function (row) {
      var name = esc(row.file_name || '최종과제.pdf');
      var size = sizeLabel(row.file_size);
      var view = viewHref(row.file_ref), down = downloadHref(row.file_ref);
      var file = name + (view
        ? ' <span class="final-list-links"><a href="' + esc(view) + '" target="_blank" rel="noopener noreferrer">보기</a>' +
          '<a href="' + esc(down) + '" download="' + name + '" rel="noopener noreferrer">내려받기</a></span>'
        : '');
      return '<tr><td data-label="제출 시각">' + esc(PL.fmtDateTime(row.created_at) || '–') + '</td>' +
        '<td data-label="제출자">' + esc(row.submitter || '–') + '</td>' +
        '<td data-label="팀원">' + esc(row.members || '–') + '</td>' +
        '<td data-label="파일">' + file + (size ? ' <span class="final-list-size">' + esc(size) + '</span>' : '') + '</td></tr>';
    }).join('');
    return '<div class="final-list-wrap"><table class="final-list-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }

  function render(listEl, subEl) {
    if (!listEl) return Promise.resolve();
    return PL.table('final_projects').list().then(function (rows) {
      listEl.innerHTML = html(rows);
      listEl.setAttribute('aria-busy', 'false');
      if (subEl) subEl.textContent = '총 ' + (rows || []).length + '팀 제출';
    }).catch(function (err) {
      listEl.innerHTML = '<p class="final-list-empty">제출 현황을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.</p>';
      listEl.setAttribute('aria-busy', 'false');
      if (subEl) subEl.textContent = '';
    });
  }

  PL.finalProjectsHtml = html;
  PL.renderFinalProjects = render;
})();
