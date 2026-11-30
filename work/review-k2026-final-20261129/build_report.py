from pathlib import Path
from xml.sax.saxutils import escape
from hashlib import sha256
from zipfile import ZipFile
from io import BytesIO
import json,sys,collections
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4,landscape
from reportlab.lib.styles import getSampleStyleSheet,ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pypdf import PdfReader,PdfWriter

sys.stdout.reconfigure(encoding='utf-8')
ROOT=Path(r'D:\bt cpp & python\Web-app-quan-li-hoc-tap')
WORK=ROOT/'work'/'review-k2026-final-20261129'
OUT=ROOT/'Bao-cao-kiem-nghiem-va-so-sanh-k2026-final-2026-11-29.pdf'
NEW=WORK/'new'/'k2026-final'/'ma-nguon'; OLD=WORK/'old'
new=json.loads((WORK/'results'/'tests-new.json').read_text(encoding='utf-8'))
old=json.loads((WORK/'results'/'tests-old.json').read_text(encoding='utf-8'))
br=json.loads((WORK/'results'/'browser-results.json').read_text(encoding='utf-8'))
summary=json.loads((WORK/'results'/'summary.json').read_text(encoding='utf-8'))
meta=json.loads((WORK/'archive-comparison.json').read_text(encoding='utf-8'))
criteria=json.loads((WORK/'criteria-revised.json').read_text(encoding='utf-8'))
syntax=json.loads((WORK/'results'/'syntax.json').read_text(encoding='utf-8-sig'))
assert len(new['results'])==177 and len(old['results'])==177
assert all(n['id']==o['id'] for n,o in zip(new['results'],old['results']))
# Source integrity: every tested source is still identical to its supplied ZIP.
checks=[]
for filename,folder,prefix in [('k2026-final.zip',NEW,'k2026-final/ma-nguon/'),('k2026-v6-final.zip',OLD,'')]:
 with ZipFile(ROOT/filename) as z:
  for entry in z.infolist():
   if entry.is_dir() or not entry.filename.startswith(prefix):continue
   rel=entry.filename[len(prefix):]
   checks.append({'archive':filename,'file':rel,'identical':(folder/rel).read_bytes()==z.read(entry)})
assert all(x['identical'] for x in checks)
(WORK/'results'/'source-integrity.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8')

sources=[
('N1','HCMUS - QĐ 1175/QĐ-KHTN ngày 24/09/2021','https://www.fit.hcmus.edu.vn/vn/LinkClick.aspx?fileticket=0aFsa6RyXKQ%3D&mid=787&tabid=346','Điều 11: điểm học phần/ngưỡng đạt; Điều 13: M/BL; Điều 14: điểm lần học cuối; Điều 15: ĐTB/ĐTBTL; Điều 17: điều kiện chương trình.','G01-G04, AC01-AC30, BB01-BB23; phạm vi theo quy chế được ứng dụng chọn.'),
('N2','HCMUS - CTĐT TTNT khóa tuyển 2025, QĐ 2847/QĐ-KHTN ngày 19/09/2025','https://hcmus.edu.vn/wp-content/uploads/2026/04/CTDT-TTNT-2025.pdf','Mục 7.1.2-7.1.3, trang 9-10; mục 7.2.2, trang 12-13; mục 7.2.3, trang 14. Đã tải và đọc các trang bảng gốc.','GR01-GR16, EX1-EX4; F01-F03. Phân nhóm và phương án tốt nghiệp.'),
('N3','Khoa CNTT HCMUS - Chương trình học TTNT / văn bản theo khóa','https://www.fit.hcmus.edu.vn/dai-hoc/tri-tue-nhan-tao/chuong-trinh','Phần Văn bản chính thức: CTĐT 2025 đã ban hành; bản 2026 đang được ghi là dự kiến, chờ ban hành.','Giới hạn áp dụng: không coi cấu hình 2025 là xác nhận chính thức riêng K2026.'),
('N4','Unicode Consortium - UAX #15: Unicode Normalization Forms','https://www.unicode.org/reports/tr15/','Chuẩn hóa Unicode, dạng tương đương tổ hợp và dựng sẵn. Quy tắc tìm không dấu/có dấu vẫn là yêu cầu sản phẩm.','C01-C10, H08-H11; UI04-UI05.'),
('N5','OWASP - Input Validation Cheat Sheet','https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html','Input Validation Strategies; Validate Structured Data: kiểu, miền giá trị, dữ liệu lồng nhau và nhất quán nghiệp vụ.','I01-I11, ST01-ST20; F06-F10 là đánh giá kỹ thuật áp dụng vào yêu cầu bảo toàn dữ liệu.'),
('N6','WHATWG - HTML Standard: Web Storage','https://html.spec.whatwg.org/multipage/webstorage.html','Mục 12.1: dữ liệu chung giữa cửa sổ; không mặc định có khóa; mục 12.2 về thao tác lưu.','ST14, UI13, F05; lý do phải thử hai tab.'),
('N7','MDN - Window.localStorage','https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage','Description / Exceptions: vùng lưu theo nguồn, SecurityError, phiên riêng tư và file://.','Điều kiện kiểm thử lưu và các giới hạn môi trường.'),
('N8','MDN - Storage.setItem()','https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem','Exceptions: QuotaExceededError khi không ghi được vì hạn mức.','ST12-ST13, F04. Yêu cầu thông báo và giữ trạng thái an toàn là tiêu chí kỹ thuật của đợt rà soát.'),
('N9','MDN - Window.beforeunload event','https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event','Usage notes: sự kiện không luôn phát; không thể coi kiểm tra hàm là bằng chứng khởi động lại trình duyệt.','Giới hạn phép thử đóng/mở; đề xuất lưu tại thời điểm dữ liệu được xác nhận.'),
('N10','ISTQB - CTFL Syllabus v4.0.1','https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf','Mục 1.3, 1.4.3-1.4.4, 4.2, 5.4: giới hạn kiểm thử, dữ liệu/bằng chứng, biên, trạng thái, quản lý phiên bản.','Thiết kế bộ tiêu chí; không suy ra phần trăm đạt testcase ẩn chính thức.'),
('N11','MDN - FileReader: error event','https://developer.mozilla.org/en-US/docs/Web/API/FileReader/error_event','Sự kiện báo lỗi đọc tệp và cách đăng ký trình xử lý.','ST19, F09; việc có phản hồi rõ là đề xuất xử lý lỗi cho luồng nhập.'),
('N12','Khoa CNTT HCMUS - Địa điểm học TTNT từ khóa 2025','https://www.fit.hcmus.edu.vn/vn/Default.aspx?id=16918&tabid=292','Thông báo ngày 24/08/2025: học toàn khóa tại 227 Nguyễn Văn Cừ.','D01-D02; phù hợp yêu cầu bỏ Linh Trung khỏi lịch mới.'),
]

findings=[
{'id':'F01','priority':'P1','title':'Đủ tổng tín chỉ Đại cương nhưng thiếu nhóm con vẫn báo đủ','cases':'GR02-GR05; UI02','loc':'js/views.js:56-65; js/grading.js:153-174','observed':'Bỏ nhóm KHXH, Toán tự chọn, KHTN hoặc môi trường rồi lấy môn nhóm khác bù số tổng. Cả 4 ca trả đủ điều kiện. UI02 xác nhận trực tiếp thiếu KHXH vẫn có nhãn Đủ điều kiện.','reason':'Cảnh báo xét tổng tín chỉ khối và môn BB, chưa xét ràng buộc chọn của từng nhóm con.','fix':'Bổ sung kiểm tra từng nhóm con, nêu đúng nhóm và lượng thiếu; giữ ca đối chứng đủ hợp lệ.','refs':['N2']},
{'id':'F02','priority':'P1','title':'Thiếu cơ cấu tối thiểu ngành/chuyên ngành vẫn báo đủ','cases':'GR06-GR07','loc':'js/grading.js:153-174; js/views.js:56-65','observed':'Giữ tổng CN ít nhất 34 TC nhưng thiếu nhóm 7.2.2.1 hoặc 7.2.2.2; ứng dụng vẫn trả đủ.','reason':'Chưa kiểm tra mức tối thiểu theo từng mục. Phần dư của 7.2.2.1 được phép chuyển theo văn bản, nên phải phân bổ đúng thay vì cộng tổng đơn giản.','fix':'Tính cơ cấu nhóm có phân bổ phần dư hợp lệ; thử cả trường hợp đủ cơ cấu và tổng đủ nhưng sai cơ cấu.','refs':['N2']},
{'id':'F03','priority':'P1','title':'Ghép ba môn 4 TC được nhận như một phương án tốt nghiệp','cases':'GR14; UI03','loc':'js/views.js:62; js/grading.js:164-165','observed':'Thay KLTN bằng CSC18105 + CSC15012 + CSC16107 (12 TC), không có CSC10204 (6 TC). Khối TN bị giới hạn thành 10/10 và giao diện báo đủ.','reason':'Ứng dụng chỉ kiểm tra số TC khối TN; chưa xác minh một trong các phương án được quy định.','fix':'Kiểm tra KLTN, TTTN hoặc bộ 6 TC + một HP 4 TC hợp lệ; không nhận cách ghép chỉ đạt số tổng.','refs':['N2']},
{'id':'F04','priority':'P1','title':'Ghi thất bại bị bỏ qua; nhập vẫn báo thành công','cases':'ST12-ST13','loc':'js/storage.js:122; js/app.js:337-338','observed':'Giả lập setItem ném QuotaExceededError: Store.save không báo lỗi; luồng nhập vẫn hiện Đã nhập dữ liệu. Hai ca logic đều không đạt.','reason':'catch rỗng nuốt lỗi ghi; bộ nhớ đang hiển thị có thể khác dữ liệu giữ được sau mở lại.','fix':'Cho save trả kết quả rõ; chỉ báo thành công khi ghi được; lỗi nhập phải có thông báo và giữ dữ liệu trước đó hoặc cho xuất cứu dữ liệu.','refs':['N8','N5']},
{'id':'F05','priority':'P1','title':'Đóng tab cũ ghi đè thay đổi của tab khác','cases':'ST14; UI13','loc':'js/app.js:2,21,386-387; js/storage.js:122','observed':'Hai tab cùng đọc điểm 6. Tab A sửa và lưu thành 8. Đóng tab B cũ, tải lại A: điểm trở về 6. Đã tái hiện bằng cả VM và trình duyệt.','reason':'Mỗi tab giữ bản S riêng; lưu toàn bộ S khi thoát/ẩn mà chưa kiểm tra phiên bản mới hơn hoặc xung đột.','fix':'Đồng bộ sự kiện storage, có số phiên bản/thời điểm sửa và xử lý xung đột; tránh ghi lại bản cũ chỉ vì tab bị đóng.','refs':['N6']},
{'id':'F06','priority':'P2','title':'Dữ liệu lưu hỏng bị thay bằng trạng thái trắng khi rời trang','cases':'ST15; UI15','loc':'js/storage.js:121-122; js/app.js:386-387','observed':'Khóa lưu chứa chuỗi hỏng BROKEN-KEEP-FOR-RECOVERY. Ứng dụng nạp fresh; khi rời trang ghi fresh lên khóa đó, không có cảnh báo trong ca đã thử.','reason':'Nhánh lỗi load trả fresh nhưng không giữ cờ lỗi hay bản gốc trước lần tự lưu tiếp theo. Đây là thiếu cơ chế phục hồi theo tiêu chí kỹ thuật tăng cường.','fix':'Giữ bản raw hỏng riêng, thông báo và cho phục hồi/nhập sao lưu trước khi ghi đè; phân biệt lần dùng đầu với đọc dữ liệu lỗi.','refs':['N5','N7']},
{'id':'F07','priority':'P1','title':'Chuỗi "false" ở điều kiện phụ bị coi là đã đạt','cases':'ST16','loc':'js/storage.js:16; js/views.js:52-54','observed':'Nhập dữ liệu đủ các môn, đặt tất cả điều kiện phụ thành chuỗi "false". Sau chuẩn hóa, giao diện vẫn có thể xét đủ điều kiện.','reason':'Chỉ xác minh extras là đối tượng; các giá trị bên trong chưa kiểm tra boolean và bị dùng theo tính đúng/sai của chuỗi.','fix':'Chỉ nhận true/false theo cấu trúc đã công bố; từ chối hoặc chuyển đổi có cảnh báo, tuyệt đối không dùng chuỗi bất kỳ để công nhận hoàn thành.','refs':['N5']},
{'id':'F08','priority':'P2','title':'Học kỳ boolean trong lịch sử được nhận thành HK1','cases':'ST17','loc':'js/storage.js:70-71','observed':'history có sem:true được giữ rồi đổi thành 1; mong đợi bỏ hoặc báo dữ liệu sai kiểu.','reason':'Number.isInteger(+h.sem) kiểm tra sau ép kiểu mà chưa loại boolean.','fix':'Kiểm tra kiểu trước khi chuyển đổi; chỉ nhận số nguyên hoặc chuỗi số được cho phép, kiểm tra lại các trường học kỳ tương tự.','refs':['N5']},
{'id':'F09','priority':'P2','title':'Không phản hồi khi FileReader đọc tệp lỗi','cases':'ST19','loc':'js/app.js:331-340','observed':'Giả lập lỗi đọc tệp: không có thông báo trong ca thử. Mã đăng ký onload nhưng chưa có onerror.','reason':'Lỗi đọc xảy ra trước JSON.parse nên không đi qua nhánh bắt lỗi định dạng.','fix':'Bổ sung onerror/onabort, thông báo rõ và giữ dữ liệu hiện có; cho phép chọn lại tệp.','refs':['N11']},
{'id':'F10','priority':'P2','title':'Cảnh báo chuyển đổi chỉ hiện khi nhập file, chưa hiện khi mở dữ liệu cũ','cases':'ST20; UI14','loc':'js/storage.js:58-61,121; js/app.js:2,336-338','observed':'Dữ liệu localStorage cũ có buổi Linh Trung tiết 3.5 bị loại lúc mở; không có cảnh báo trên giao diện trong ca đã thử. Nhập file đã có ghi chú, nhưng đường mở lại chưa hiển thị.','reason':'Store.fix tạo notes; đường khởi tạo Store.load chưa chuyển chúng thành cảnh báo cho người dùng.','fix':'Dùng chung báo cáo chuyển đổi cho load và import; ghi rõ buổi bị bỏ/đổi và giữ khả năng xem lại.','refs':['N5']},
]
(WORK/'results'/'findings.json').write_text(json.dumps(findings,ensure_ascii=False,indent=2),encoding='utf-8')

pdfmetrics.registerFont(TTFont('Arial',r'C:\Windows\Fonts\arial.ttf'))
pdfmetrics.registerFont(TTFont('Arial-Bold',r'C:\Windows\Fonts\arialbd.ttf'))
pdfmetrics.registerFont(TTFont('Arial-Italic',r'C:\Windows\Fonts\ariali.ttf'))
pdfmetrics.registerFontFamily('Arial',normal='Arial',bold='Arial-Bold',italic='Arial-Italic',boldItalic='Arial-Bold')
W,H=landscape(A4);M=40;CW=W-2*M
INK=colors.HexColor('#173348');MUTED=colors.HexColor('#51697D');TEAL=colors.HexColor('#0B7165');LINE=colors.HexColor('#D9E3EA')
styles=getSampleStyleSheet()
for name,font,size,leading,color,after in [('TitleV','Arial-Bold',26,32,INK,14),('H1V','Arial-Bold',18,23,INK,12),('H2V','Arial-Bold',12.2,17,TEAL,8),('BodyV','Arial',10.6,14.7,INK,8),('CellV','Arial',9.4,12.7,INK,0),('SmallV','Arial',8.5,11.5,MUTED,5),('HeadV','Arial-Bold',9.1,12,colors.white,0)]:
 styles.add(ParagraphStyle(name=name,fontName=font,fontSize=size,leading=leading,textColor=color,spaceAfter=after,splitLongWords=True))
styles.add(ParagraphStyle(name='TOCV',fontName='Arial',fontSize=11,leading=19,leftIndent=0,firstLineIndent=0,spaceBefore=0))

def P(text,style='BodyV'):return Paragraph(text,styles[style])
def E(value):return escape(str(value))
def ref(*ids):return ' '.join(f'<link href="#{x}" color="#155F91">[{x}]</link>' for x in ids)
def tbl(headers,rows,widths,small=False):
 data=[[P(x,'HeadV') for x in headers]]+[[P(str(c),'SmallV' if small else 'CellV') for c in row] for row in rows]
 t=Table(data,colWidths=widths,repeatRows=1,hAlign='LEFT')
 cmds=[('BACKGROUND',(0,0),(-1,0),INK),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),7 if not small else 4),('BOTTOMPADDING',(0,0),(-1,-1),7 if not small else 4),('LINEBELOW',(0,0),(-1,-1),.5,LINE)]
 for i in range(2,len(data),2):cmds.append(('BACKGROUND',(0,i),(-1,i),colors.HexColor('#F3F7FA')))
 t.setStyle(TableStyle(cmds));return t

def box(text):
 t=Table([[P(text)]],colWidths=[CW]);t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),colors.HexColor('#ECF6F2')),('BOX',(0,0),(-1,-1),.5,LINE),('LEFTPADDING',(0,0),(-1,-1),12),('RIGHTPADDING',(0,0),(-1,-1),12),('TOPPADDING',(0,0),(-1,-1),11),('BOTTOMPADDING',(0,0),(-1,-1),5)]));return t
story=[]
def add(*x):story.extend(x)
def chapter(title,key):
 add(PageBreak());h=P(title,'H1V');h._toc=(title,key);add(h)

def footer(c,doc):
 c.setStrokeColor(LINE);c.setLineWidth(.5);c.line(M,29,W-M,29);c.setFillColor(MUTED);c.setFont('Arial',8)
 c.drawString(M,17,'Kiểm nghiệm k2026-final | 29/11/2026 | Bản báo cáo 1.0')
 c.drawRightString(W-M,17,f'Trang {doc.page}')

class ReportDoc(SimpleDocTemplate):
 def afterFlowable(self,flowable):
  if hasattr(flowable,'_toc'):
   title,key=flowable._toc;self.canv.bookmarkPage(key);self.canv.addOutlineEntry(title,key,level=0,closed=False);self.notify('TOCEntry',(0,title,self.page,key)) if key!='toc' else None

add(P('KIỂM NGHIỆM VÀ SO SÁNH<br/>k2026-final','TitleV'))
add(P('Bản mới: k2026-final.zip | Mốc so sánh: k2026-v6-final.zip | Ngày 29/11/2026'))
add(box('<b>Kết luận:</b> Bản mới đã qua 80/80 ca hồi quy hiệu chỉnh của báo cáo trước. Khi mở rộng tiêu chí, đạt <b>162/177 ca logic (91,53%)</b>; bản trước đạt <b>123/177 (69,49%)</b>. Chưa đủ điều kiện nghiệm thu toàn bộ vì còn lỗi xét cơ cấu chương trình và bảo vệ dữ liệu.'))
add(Spacer(1,13),tbl(['Lớp kiểm tra','Bản mới','Ý nghĩa'],[
 ['Hồi quy báo cáo trước','80/80 - 100%','76 ca logic + 4 bố cục; đã điều chỉnh cách chấp nhận sửa dữ liệu/cảnh báo.'],
 ['Logic mở rộng','162/177 - 91,53%','15 ca chưa đạt, nhóm thành 10 vấn đề F01-F10.'],
 ['Giao diện bản mới','14/19 - 73,68%','19 ca có chấm; thêm 1 quan sát ranh giới lưu không cộng tỷ lệ.'],
 ['Kiểm tra cú pháp','9/9 tệp mỗi bản','8 script trong js + service worker; không phát hiện lỗi cú pháp.'],
 ],[180,150,CW-330]))
add(Spacer(1,9),P('<b>Ưu tiên quyết định sửa:</b> kiểm tra đúng nhóm môn và phương án tốt nghiệp; báo lỗi khi ghi thất bại; ngăn tab cũ ghi đè; kiểm tra kiểu dữ liệu điều kiện phụ.'))
add(P('Tỷ lệ trên là số ca đạt / số ca đã chạy trong từng lớp, không phải điểm chất lượng chung, không phải phần trăm testcase ẩn của bên chấm. Không có quyền truy cập bộ testcase ẩn chính thức.','SmallV'))

chapter('Mục lục','toc')
toc=TableOfContents();toc.levelStyles=[styles['TOCV']];add(toc)
add(Spacer(1,18),P('Tài liệu gồm kết luận, tiêu chí đã sửa, mức đạt theo phần, bảng lỗi có cách tái hiện, so sánh, đề xuất, nguồn tham khảo riêng và phụ lục kết quả. Các tệp bằng chứng và bộ chạy được nhúng trong PDF để chia sẻ một tệp.','SmallV'))

chapter('1. Phạm vi, phiên bản và tính toàn vẹn','scope')
add(P('Đầu vào là báo cáo HTML do người dùng cung cấp và hai ZIP trong thư mục dự án. Kết luận được lập từ việc đọc nguồn, chạy bộ kiểm thử tự xây dựng và thao tác trình duyệt thật. Các báo cáo nằm trong ZIP được xem là tài liệu tham khảo; các nhãn PASS trong đó không được dùng thay kết quả chạy lần này.'))
add(tbl(['Đối tượng','Dung lượng','SHA256'],[
 ['k2026-final.zip','21.676.211 byte','572895470F7C86FDAF208A9DD1628F6B88453CF827E7A5566B54503B348F4DD9'],
 ['k2026-v6-final.zip','57.046 byte','761D14541F604AD3C49342C5B176274491B2349C1C5F51F20D819E242A3B3157'],
 ['ZIP con trong gói mới','59.291 byte','Toàn bộ 14 tệp ứng dụng khớp với thư mục ma-nguon của gói mới.'],
 ],[180,120,CW-300]))
add(Spacer(1,9),P('Mốc cũ trực tiếp là k2026-v6-final.zip còn hiện hữu, không phải ZIP v6 đời đầu đã vắng mặt. Hai bản ứng dụng được chạy cùng bộ tiêu chí, cùng bộ dữ liệu. Các tệp nguồn đã kiểm tra lại khớp ZIP sau kiểm nghiệm; không sửa mã sản phẩm.'))
add(P('<b>Cách chạy:</b> 177 ca mỗi bản nạp 7 tệp JavaScript gốc vào Node VM; DOM, hộp thoại, lưu trữ và FileReader được giả lập có kiểm soát. Các hàm và bộ điều phối ứng dụng là mã gốc. Trình duyệt Chromium trong ứng dụng dùng localhost:8773 để kiểm tra giao diện, nhập tệp, reload, đóng/mở tab và đa tab.'))
add(P('<b>Căn cứ học vụ:</b> ứng dụng cấu hình CTĐT 2025 và QĐ 1175; đánh giá theo cấu hình đó. Trang Khoa ghi bản 2026 là dự kiến/chờ ban hành, nên chưa xác nhận đây là quy tắc chính thức riêng K2026. '+ref('N1','N2','N3')))
add(P('<b>Lưu trữ tệp công việc:</b> chỉ ghi trong D:\\bt cpp &amp; python\\Web-app-quan-li-hoc-tap; tệp làm việc trong work/review-k2026-final-20261129. Không tạo bản sao báo cáo, mã giải nén hay tệp thử ở ổ C. Các thư viện và phông chữ có sẵn ở C chỉ được đọc.','SmallV'))

chapter('2. Bộ tiêu chí cũ đủ chưa và đã được sửa thế nào?','criteria')
add(P('<b>Chưa đủ phạm vi để nghiệm thu toàn bộ.</b> Bộ 80 ca cũ phù hợp hồi quy các yêu cầu đã nêu, nhưng thiếu cơ cấu CTĐT, từng môn BB, lỗi ghi, đa tab và một số kiểu dữ liệu. Không có một chuẩn chung cho phép từ số ca này suy ra đạt bộ chấm ẩn. Bộ mới có đầu vào, kết quả mong đợi và dấu vết kết quả để tái lập. '+ref('N10')))
rows=[
 ['Cách đo','Tách hồi quy, logic mở rộng, trình duyệt, cú pháp và ca chưa chạy. Không chuyển nhãn VM thành chứng cứ khởi động lại trình duyệt.','Toàn báo cáo',ref('N10')],
 ['I05-I06','Chấp nhận giữ dữ liệu hoặc báo rõ chuyển đổi/mục bị loại qua Store.notes và dấu migrated; không buộc một tên thuộc tính migrationWarnings.','Chạy lại cả hai bản',ref('N5')],
 ['I08','Chấp nhận loại bỏ hoặc sửa về đúng khối kèm ghi chú; không buộc chỉ được loại bỏ.','Chạy lại cả hai bản',ref('N5')],
 ['Tín chỉ / ĐTB','Bổ sung biên, trọng số độc lập, 6 học kỳ, 23 ca kiểm từng BB, nhóm con và phương án tốt nghiệp.','AC, BB, GR, EX',ref('N1','N2')],
 ['Lưu / nhập','Bổ sung bảo toàn mọi trường, kiểu lồng nhau, lỗi ghi, dữ liệu hỏng, đa tab, lỗi đọc file.','ST01-ST20',ref('N5','N6','N8','N11')],
 ['Mô phỏng','Thay điểm cũ, không cộng đôi, không đổi điểm thật, phạm vi kỳ, đích không thể đạt.','WF01-WF08',ref('N1')],
 ['Giao diện','Đo 1366/1024/800/390px; thao tác tìm kiếm, cải thiện, mô phỏng, nhập, mở tab và tái hiện lỗi.','LAY; UI01-UI15',ref('N4','N7')],
]
add(tbl(['Phần','Điều chỉnh / bổ sung','Ca áp dụng','Nguồn'],rows,[120,430,130,CW-680]))
add(Spacer(1,10),P('Các tiêu chí thông báo lỗi, giữ dữ liệu hỏng để phục hồi và xử lý xung đột là đánh giá kỹ thuật áp dụng vào mục tiêu bảo toàn dữ liệu; không trình bày như điều khoản học vụ bắt buộc của Trường.','SmallV'))

chapter('3. Mức đạt theo từng phần','results')
groups=[
 ('Học lại / cải thiện',lambda x:x['id'].startswith('A') and not x['id'].startswith('AC') or x['id'] in ['H01','H02','H03','H04','H05','H06','H07']),
 ('Toán và cơ sở ngành',lambda x:x['id'].startswith('B') and not x['id'].startswith('BB')),
 ('Tìm kiếm tiếng Việt',lambda x:x['id'].startswith('C') or x['id'] in ['H08','H09','H10','H11']),
 ('Cơ sở học và lịch học',lambda x:x['id'].startswith('D') or x['id'].startswith('R')),
 ('Nhập/chuyển đổi hồi quy',lambda x:x['id'].startswith('I')),
 ('Điểm và tín chỉ: công thức/biên',lambda x:x['id'].startswith('G') and not x['id'].startswith('GR') or x['id'].startswith('AC')),
 ('Cấu trúc CTĐT / môn thiếu',lambda x:x['id'].startswith(('GR','BB','EX'))),
 ('Lưu/xuất nhập mở rộng',lambda x:x['id'].startswith('ST')),
 ('Mô phỏng điểm',lambda x:x['id'].startswith(('Q','WF'))),
]
rows=[];counts=[]
for name,predicate in groups:
 ns=[x for x in new['results'] if predicate(x)];os=[x for x in old['results'] if predicate(x)]
 assert len(ns)==len(os)
 np=sum(x['status']=='PASS' for x in ns);op=sum(x['status']=='PASS' for x in os);n=len(ns)
 counts.append((name,np,n));rows.append([name,f'{op}/{n} ({op/n*100:.2f}%)',f'<b>{np}/{n} ({np/n*100:.2f}%)</b>'])
assert sum(n for _,_,n in counts)==177
rows.append(['Tổng logic','123/177 (69,49%)','<b>162/177 (91,53%)</b>'])
add(tbl(['Phần','Bản trước','Bản mới'],rows,[CW-350,175,175]))
add(Spacer(1,9),P('Cấu trúc CTĐT đạt 36/43 gồm 23/23 ca kiểm từng HP bắt buộc; còn 7 ca cơ cấu nhóm/phương án không đạt. Tín chỉ/ĐTB đạt 34/34 chỉ chứng minh các công thức và dữ liệu đã thử, không chứng nhận toàn bộ quy chế hay dữ liệu Portal.'))
add(P('Trình duyệt: bản mới 14/19 ca có chấm (73,68%); 5 ca không đạt trùng các nhóm lỗi đã liệt kê. Bố cục hai bản đều đạt 4/4. Một quan sát UI16 chưa chốt tiêu chí nên không cộng vào mẫu số. Cú pháp 18/18 tệp của cả hai bản đạt.','SmallV'))

chapter('4. Bảng vấn đề còn lại để quyết định sửa','findings')
add(P('P1: ưu tiên trước khi dùng để kết luận điều kiện học tập hoặc tin cậy lưu dữ liệu. P2: cải thiện phục hồi và phản hồi lỗi. Đây là mức ưu tiên của đợt kiểm nghiệm.'))
add(tbl(['Mã / ưu tiên','Vấn đề','Ca không đạt','Đề xuất ngắn'],[[f"<b>{f['id']}</b><br/>{f['priority']}",E(f['title']),E(f['cases']),E(f['fix'])] for f in findings],[60,250,125,CW-435]))

for start in range(0,len(findings),2):
 chapter(f'4.{start//2+1}. Bằng chứng và cách tái hiện {findings[start]["id"]}-{findings[min(start+1,len(findings)-1)]["id"]}',f'detail-{start}')
 for f in findings[start:start+2]:
  add(P(f"{f['id']} - {f['title']} ({f['priority']})",'H2V'))
  add(P('<b>Ca / vị trí:</b> '+E(f['cases'])+' | '+E(f['loc']),'SmallV'))
  add(P('<b>Thao tác và kết quả:</b> '+E(f['observed'])))
  add(P('<b>Nguyên nhân:</b> '+E(f['reason'])+' '+ref(*f['refs'])))
  add(P('<b>Đề xuất:</b> '+E(f['fix'])))

chapter('5. So sánh ưu điểm và điểm còn kém','comparison')
add(P('Trên cùng 177 ca logic, bản mới sửa được <b>39 ca</b> trước đó không đạt; chưa ghi nhận ca bản trước đạt mà bản mới không đạt. Đây là kết luận trong phạm vi bộ chạy, không bảo đảm không còn hồi quy ở mọi tình huống.'))
add(tbl(['Nội dung','Bản trước','Bản mới / đánh giá'],[
 ['Mảng trong courses/bản ghi','Có thể mất điểm khi lưu','Đã chuẩn hóa/từ chối đúng trong I01, I02, I11, ST04, ST07.'],
 ['Lịch sử trùng kỳ','Có thể cộng trùng đăng ký','Đã khử trùng; I03 đạt, có ghi chú cho đường nhập.'],
 ['Lịch và nhóm môn nhập','Chưa chặn đủ mã/cơ sở/nhóm sai','I04-I08 đạt sau khi chấp nhận sửa đúng nhóm kèm thông báo.'],
 ['Mục tiêu theo kỳ','Bị ảnh hưởng điểm thật kỳ sau','Q01 đạt; đã có thống kê đến mốc kỳ.'],
 ['Cải thiện đang chờ điểm','Không có ô mô phỏng phù hợp','Q02, WF01-WF02 và UI07-UI09 đạt.'],
 ['Môn bắt buộc còn thiếu','Chưa cảnh báo đủ theo từng HP','23/23 ca BB đạt; GR16 giữ cảnh báo cho môn chưa đạt bị bỏ khỏi kế hoạch.'],
 ['Cơ cấu và độ bền dữ liệu','Còn lỗi','F01-F10 vẫn cần xử lý; không xem qua hồi quy cũ là đủ nghiệm thu.'],
 ],[165,220,CW-385]))
add(Spacer(1,8),P('7/14 tệp ứng dụng thay đổi. Tổng tệp ứng dụng tăng từ 163.828 lên 170.757 byte (+6.929 byte; khoảng 4,23%). ZIP ngoài lớn hơn chủ yếu vì kèm báo cáo và PDF quy chế, không phải bằng chứng ứng dụng chạy chậm hơn. ZIP con ứng dụng là 59.291 byte.'))
add(P('Service worker đổi tên cache từ v16 sang v18. Đây là thay đổi mã có lợi cho phát hành bản mới; khả năng cập nhật cache/offline thực tế chưa được kiểm tra trong đợt này. Không ghi nhận nhược điểm mới đã chứng minh chỉ từ tăng dung lượng.','SmallV'))

chapter('6. Đề xuất cải thiện và kiểm tra lại','recommendations')
add(tbl(['Ưu tiên','Tệp / phần','Việc đề xuất','Điều kiện kiểm tra lại'],[
 ['1','grading.js / views.js','Tạo bộ kiểm tra cấu trúc CTĐT riêng: nhóm con, phân bổ phần dư, phương án tốt nghiệp; cảnh báo cụ thể.','GR02-GR07, GR14 và UI02-UI03 không còn báo đủ sai; ca đủ hợp lệ vẫn qua.'],
 ['2','storage.js / app.js','save trả kết quả; nhập chỉ báo thành công khi lưu được; xử lý xung đột giữa tab.','ST12-ST14, UI13; điểm 8 không quay về 6 sau đóng tab cũ.'],
 ['3','storage.js','Kiểm tra boolean/kiểu học kỳ, lược đồ lồng nhau, giữ raw hỏng để cứu; ghi nhật ký chuyển đổi.','ST15-ST17, ST20, UI14-UI15.'],
 ['4','app.js / views.js','Bắt lỗi đọc/huỷ file; hiển thị notes ở cả load và import; chỉ rõ lưu cục bộ so với sao lưu tệp.','ST19; thao tác lỗi không mất trạng thái và có phản hồi rõ.'],
 ['5','Dữ liệu/quy tắc','Tách phiên bản cấu trúc dữ liệu khỏi tên khóa; xác nhận CTĐT đúng khóa khi có văn bản chính thức.','Bộ dữ liệu cũ được chuyển đổi có báo cáo; kiểm lại toàn bộ ca liên quan.'],
 ],[50,155,320,CW-525]))
add(Spacer(1,10),P('<b>Quan sát cần nhóm chốt:</b> UI16 nhập 9 nhưng đóng ô điểm khi chưa rời focus; mở lại còn 6. Ca này chưa cộng tỷ lệ vì cần thống nhất thời điểm một lần nhập được coi là đã xác nhận. Nếu muốn tự lưu ngay khi gõ, bổ sung cơ chế tương ứng; nếu lưu khi kết thúc chỉnh sửa, cần phản hồi rõ trên giao diện.'))
add(P('Nhãn “Sao lưu gần nhất” hiện dùng savedAt được cập nhật mỗi lần lưu cục bộ; nên đổi thành “Lưu cục bộ gần nhất”, hoặc lưu thời điểm xuất tệp riêng. Cần chốt cách diễn tả M/BL, hủy/thay thế HP tự chọn hợp lệ, và cách xem toàn bộ danh sách BB khi cảnh báo đang rút gọn 5 tên. Các điểm này chưa bị chấm thành lỗi dữ liệu trong bộ 177 ca.','SmallV'))
add(box('<b>Đề nghị nghiệm thu:</b> chốt tiêu chí ranh giới lưu và cấu hình học vụ; sửa P1; chạy lại các ca lỗi và toàn bộ hồi quy; xác nhận trực tiếp những mục còn chưa chạy trước khi công bố bảo đảm tương ứng. Người dùng/nhóm quyết định sửa; đợt này chỉ sửa bộ tiêu chí và báo cáo.'))

chapter('7. Những phần chưa kiểm chứng và giới hạn kết luận','limits')
add(tbl(['Phần','Trạng thái','Ảnh hưởng'],[
 ['Testcase ẩn của bên chấm','Không có quyền truy cập','Không có phần trăm hay cam kết đạt bộ chấm chính thức. Ca biên tự xây dựng đã được áp dụng.'],
 ['Thoát và khởi động lại toàn bộ tiến trình trình duyệt','Chưa chạy trực tiếp','Đã thử reload và đóng/mở tab thật; VM reload chỉ là mô phỏng.'],
 ['Buộc dừng tiến trình / mất điện','Chưa chạy','Không xác nhận độ bền trước sự cố của toàn hệ thống.'],
 ['Tệp xuất tải xuống thật trong trình duyệt','Chưa xác nhận','Đã kiểm tra Blob JSON và tác động điều khiển trong VM; không tải tự động sang thư mục mặc định ở C.'],
 ['Offline / nâng cấp cache PWA','Chưa chạy đầy đủ','Kiểm tra cú pháp và đọc mã service worker không thay cho thử cache cũ sang mới.'],
 ['Trình duyệt và thiết bị khác','Chưa lập ma trận đầy đủ','Giao diện chạy trên Chromium của trình duyệt trong ứng dụng; chưa suy rộng sang mọi trình duyệt.'],
 ['Dữ liệu Portal / CTĐT chính thức K2026','Chưa đối chiếu','Phần học vụ đánh giá theo cấu hình 2025 trong mã và nguồn đã nêu.'],
 ],[215,155,CW-370]))
add(Spacer(1,12),P('Lưu trữ trình duyệt phụ thuộc cùng nguồn và hồ sơ. Đổi giao thức/máy chủ/cổng, dùng chế độ riêng tư hoặc mở file:// có thể đổi hành vi; không tự coi đó là lỗi mất dữ liệu của ứng dụng. '+ref('N7')))
add(P('Không đưa hiệu năng, an ninh toàn diện hay mọi yêu cầu ngoài phạm vi thành các mục đã được chứng nhận. Các tỷ lệ là mô tả những ca thực sự chạy, không phải đánh giá chủ quan theo thang điểm.','SmallV'))

chapter('8. Nguồn tham khảo - mục lục riêng','sources')
add(P('Nguồn học vụ: N1-N3, N12. Nguồn kỹ thuật: N4-N9, N11. Phương pháp kiểm thử: N10. Đối chiếu ngày 29/11/2026. Các kết quả và đề xuất áp dụng vào mã là phân tích của đợt kiểm nghiệm.','SmallV'))
for batch_index,batch in enumerate([sources[:6],sources[6:]]):
 if batch_index:add(PageBreak(),P('8. Nguồn tham khảo (tiếp)','H1V'))
 source_rows=[]
 for sid,title,url,part,usage in batch:
  source_rows.append([f'<a name="{sid}"/><b>{sid}. <link href="{escape(url)}" color="#155F91">{E(title)}</link></b><br/>{E(url)}', '<b>Phần tra cứu:</b> '+E(part)+'<br/><b>Áp dụng:</b> '+E(usage)])
 add(tbl(['Nguồn / đường dẫn','Phần tra cứu và liên kết tiêu chí'],source_rows,[CW*.51,CW*.49],small=True))

chapter('Phụ lục A. Danh sách 177 ca logic và kết quả hai bản','appendix-a')
add(P('PASS/FAIL là kết quả lần chạy này. Toàn bộ expected/actual được nhúng ở hai tệp JSON trong PDF. Các ca BB kiểm riêng từng môn nên không nên đọc phần trăm tổng như thước đo rủi ro có trọng số.','SmallV'))
rows=[]
for n,o in zip(new['results'],old['results']):
 rows.append([E(n['id']),E(n['name']),o['status'],n['status']])
add(tbl(['Mã','Tiêu chí / tình huống','Bản trước','Bản mới'],rows,[48,CW-178,65,65],small=True))

chapter('Phụ lục B. Trình duyệt, cú pháp và bằng chứng có thể tái lập','appendix-b')
rows=[]
for x in br['results']:
 val=json.dumps(x['actual'],ensure_ascii=False,separators=(',',':'))
 rows.append([E(x['id']),E(x['name']),E(val),E(x['status'])])
browser_table=tbl(['Mã','Tình huống','Quan sát','Kết quả'],rows,[110,CW-330,145,75],small=True)
browser_table.setStyle(TableStyle([('TOPPADDING',(0,0),(-1,-1),2),('BOTTOMPADDING',(0,0),(-1,-1),2)]))
add(browser_table)
add(Spacer(1,10),P('Cú pháp: '+str(sum(x['Passed'] for x in syntax))+'/'+str(len(syntax))+' script đạt; 28/28 tệp ứng dụng của hai bản khớp ZIP sau kiểm nghiệm. Không chỉnh sửa nguồn sản phẩm.','SmallV'))
add(P('<b>Tệp nhúng:</b> criteria-revised.json; tests-new.json; tests-old.json; browser-results.json; audit-expanded.cjs; source.diff; README-tai-lap.txt. Có thể mở mục Attachments của trình đọc PDF hỗ trợ. Bộ chạy dùng thư viện chuẩn Node.js, tham số đường dẫn mã nguồn và nhãn new/old; môi trường VM không thay thế các bước thao tác trình duyệt ghi trong báo cáo.','SmallV'))

DOC=ReportDoc(str(OUT),pagesize=(W,H),leftMargin=M,rightMargin=M,topMargin=34,bottomMargin=42,title='Kiểm nghiệm và so sánh k2026-final - 29/11/2026',author='Báo cáo theo yêu cầu người dùng',subject='Tiêu chí mở rộng, kết quả chạy, lỗi còn lại và nguồn đối chiếu')
DOC.multiBuild(story,onFirstPage=footer,onLaterPages=footer)
# Embed reproducibility evidence without creating another PDF copy.
readme='''TAI LAP KIEM THU\n1. Trich xuat ma nguon tu hai ZIP khop SHA256 trong bao cao.\n2. Luu audit-expanded.cjs vao thu muc lam viec tren D.\n3. Chay: node audit-expanded.cjs "DUONG_DAN_MA_NGUON_MOI" new\n4. Chay: node audit-expanded.cjs "DUONG_DAN_MA_NGUON_CU" old\n5. Ket qua ghi vao results/ canh script. Cac ca trinh duyet la ghi nhan thao tac that, can lap lai theo bang trong PDF.\n6. Khong suy ra ket qua testcase an chinh thuc tu bo ca nay.\n'''
writer=PdfWriter(clone_from=BytesIO(OUT.read_bytes()))
for name,p in [('criteria-revised.json',WORK/'criteria-revised.json'),('tests-new.json',WORK/'results'/'tests-new.json'),('tests-old.json',WORK/'results'/'tests-old.json'),('browser-results.json',WORK/'results'/'browser-results.json'),('audit-expanded.cjs',WORK/'audit-expanded.cjs'),('source.diff',WORK/'source.diff')]:writer.add_attachment(name,p.read_bytes())
writer.add_attachment('README-tai-lap.txt',readme.encode('utf-8'))
buf=BytesIO();writer.write(buf);OUT.write_bytes(buf.getvalue())
r=PdfReader(OUT)
print(json.dumps({'output':str(OUT),'pages':len(r.pages),'bytes':OUT.stat().st_size,'attachments':list(r.attachments.keys()),'sha256':sha256(OUT.read_bytes()).hexdigest().upper()},ensure_ascii=False))