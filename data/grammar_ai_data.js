/* Destination Path – Dữ liệu Đồ thị Tri thức Ngữ pháp B2→C2, Chẩn đoán lỗi AI,
   Xưởng lắp câu (Sentence Builder), Khung sinh bài tập thích ứng & Ứng dụng thực tế.
   100% nội dung tự biên soạn, không sao chép giáo trình có bản quyền, không chứa thông tin cá nhân. */
window.DEST_GRAMMAR_AI = (function () {
  'use strict';

  // 1. 11 Cụm chuyên đề ngữ pháp cốt lõi (Domains) kết nối xuyên suốt B2 -> C1/C2
  var DOMAINS = [
    { id: 'tenses', name: 'Thì & Thể (Tense & Aspect)', short: 'Thì & Thể', icon: '⏱️', color: '#3f51b5', col: 0,
      desc: 'Trục thời gian Hiện tại – Quá khứ – Tương lai từ quy tắc cốt lõi B2 đến sắc thái tinh tế C1–C2.' },
    { id: 'modals', name: 'Khuyết thiếu & Suy đoán (Modality)', short: 'Modals', icon: '🔐', color: '#00796b', col: 1,
      desc: 'Khả năng, nghĩa vụ, phê bình và suy luận quá khứ (modal perfects) cùng bán khuyết thiếu.' },
    { id: 'conditionals', name: 'Điều kiện & Giả định (Conditionals & Unreal)', short: 'Điều kiện & Wish', icon: '🔀', color: '#c62828', col: 2,
      desc: 'Câu điều kiện loại 0–3, hỗn hợp, đảo ngữ điều kiện, wish/if only, It’s high time, would rather.' },
    { id: 'passive', name: 'Bị động & Sai khiến (Passive & Causative)', short: 'Bị động', icon: '⚙️', color: '#5e35b1', col: 1,
      desc: 'Bị động các thì, bị động khách quan tường thuật (It is said / S + be said to) và have/get sth done.' },
    { id: 'complements', name: 'V-ing, To-V & Thức giả định (Complements)', short: 'V-ing / To-V', icon: '🧩', color: '#00838f', col: 2,
      desc: 'Mẫu động từ đi kèm V-ing / to-V đổi nghĩa, tân ngữ giả it và thức giả định (mandative subjunctive).' },
    { id: 'reporting', name: 'Câu tường thuật (Reporting)', short: 'Tường thuật', icon: '💬', color: '#6d4c41', col: 1,
      desc: 'Lùi thì, ngoại lệ không lùi thì, động từ tường thuật nâng cao và báo cáo khách quan.' },
    { id: 'clauses', name: 'Mệnh đề & Phân từ (Clauses & Participles)', short: 'Mệnh đề', icon: '🔗', color: '#2e7d32', col: 2,
      desc: 'Mệnh đề quan hệ, rút gọn phân từ (V-ing / V3 / Having V3), nguyên nhân, mục đích và nhượng bộ.' },
    { id: 'inversion', name: 'Đảo ngữ & Nhấn mạnh (Inversion & Emphasis)', short: 'Đảo ngữ & Chẻ', icon: '⚡', color: '#d84315', col: 3,
      desc: 'Đảo ngữ phủ định/giới hạn, Hardly/No sooner, câu chẻ (Cleft sentences) và Fronting C1–C2.' },
    { id: 'nouns', name: 'Mạo từ, Lượng từ & Cụm danh từ (Noun Phrases)', short: 'Cụm danh từ', icon: '📦', color: '#1565c0', col: 0,
      desc: 'Đếm được/không đếm được, a/an/the/zero article, lượng từ, sở hữu cách và danh từ hóa (nominalisation).' },
    { id: 'modifiers', name: 'So sánh, Tính từ & Trạng từ (Modifiers)', short: 'Tính & Trạng từ', icon: '📐', color: '#ad1457', col: 0,
      desc: 'So sánh hơn/nhất/kép, so/such/too/enough, tính từ phân bậc/tuyệt đối và vị trí trạng từ.' },
    { id: 'questions', name: 'Câu hỏi & Gián tiếp lịch sự (Questions)', short: 'Câu hỏi', icon: '❓', color: '#ef6c00', col: 0,
      desc: 'Câu hỏi chủ ngữ/tân ngữ, câu hỏi đuôi (question tags) và câu hỏi gián tiếp lịch sự.' }
  ];

  // 2. Hồ sơ chuyên sâu cho từng Unit ngữ pháp (27 Unit: 14 B2 + 13 C1–C2)
  // Toạ độ (x, y) trên khung SVG 1120 x 720 được bố trí thành đồ thị luồng trái (B2 nền tảng) -> phải (C1–C2 đỉnh cao)
  var UNIT_META = {
    'b2-01': {
      domain: 'tenses', x: 120, y: 85, twin: 'c1c2-01',
      formula: 'S + V(s/es) | am/is/are + V-ing | have/has + V3 | have/has been + V-ing',
      trapWrong: 'I am understanding this contract, and we have signed it yesterday.',
      trapRight: 'I understand this contract, and we signed it yesterday.',
      trapNote: 'Không chia tiếp diễn với stative verbs (understand, know, consist of); không dùng hiện tại hoàn thành với mốc quá khứ đã đóng (yesterday, in 2023).',
      signals: ['every week', 'currently', 'since / for', 'so far', 'yet / already', 'How many vs How long']
    },
    'c1c2-01': {
      domain: 'tenses', x: 350, y: 85, twin: 'b2-01',
      formula: 'S + do/does + V (nhấn mạnh) | is/are + always/forever + V-ing | S + is/are being + Adj (hành xử tạm thời)',
      trapWrong: 'Although the carrier delays often, they does send updates, and Tom is being exhausted.',
      trapRight: 'Although the carrier delays often, they do send updates, and Tom is exhausted.',
      trapNote: 'Sau do/does nhấn mạnh dùng V nguyên mẫu; chỉ dùng "be being + adj" cho hành vi có chủ ý (blunt, stubborn), không dùng cho trạng thái thể chất (exhausted, hungry).',
      signals: ['do/does + bare V', 'forever/continually + V-ing', 'I enclose / hereby declare', 'is being + behaviour adj']
    },
    'b2-03': {
      domain: 'tenses', x: 120, y: 180, twin: 'c1c2-03',
      formula: 'S + V2/ed | was/were + V-ing | had + V3 | had been + V-ing | used to V vs be/get used to V-ing',
      trapWrong: 'At first I wasn’t used to work night shifts, and the truck left before we arrived.',
      trapRight: 'At first I wasn’t used to working night shifts, and the truck had left before we arrived.',
      trapNote: 'Sau "be/get used to" chữ "to" là giới từ nên bắt buộc cộng V-ing/Danh từ; hành động xảy ra trước một mốc quá khứ khác phải lùi về had + V3.',
      signals: ['while / when', 'by the time + V2, had V3', 'used to V', 'be/get used to + V-ing']
    },
    'c1c2-03': {
      domain: 'tenses', x: 350, y: 180, twin: 'b2-03',
      formula: 'was/were going to / about to / on the point of V-ing | I wondered / was hoping if you could... (lịch sự)',
      trapWrong: 'There would be an old warehouse near the pier, and I am wondering if you can lower the fee.',
      trapRight: 'There used to be an old warehouse near the pier, and I was wondering if you could lower the fee.',
      trapNote: 'Would chỉ dùng cho hành động lặp lại trong quá khứ, tuyệt đối không dùng cho trạng thái (be, live, own); lùi về quá khứ tiếp diễn giúp lời đề nghị lịch sự hơn hẳn.',
      signals: ['used to (state) vs would (action)', 'was on the point of V-ing', 'I was wondering / hoping...']
    },
    'b2-05': {
      domain: 'tenses', x: 120, y: 275, twin: 'c1c2-05',
      formula: 'will V | be going to V | will be V-ing | will have V3 | When/As soon as/Until + HTĐ/HTHT (không dùng will)',
      trapWrong: 'We will release the payment as soon as the shipment will pass customs inspection.',
      trapRight: 'We will release the payment as soon as the shipment passes (or has passed) customs inspection.',
      trapNote: 'Bẫy kinh điển của người Việt: dịch chữ "sẽ" sang "will" trong mệnh đề thời gian (after, when, as soon as, until, once, by the time). Mệnh đề thời gian chỉ dùng thì hiện tại!',
      signals: ['by Friday (will have V3)', 'this time tomorrow (will be V-ing)', 'as soon as / once / until + Present']
    },
    'c1c2-05': {
      domain: 'tenses', x: 350, y: 275, twin: 'b2-05',
      formula: 'be to + V (quy định/lịch trang trọng) | be due to V | be on the verge/brink of V-ing | was/were to have V3',
      trapWrong: 'All visitors are sign in at gate B, and the merger is on the verge to collapse.',
      trapRight: 'All visitors are to sign in at gate B, and the merger is on the verge of collapsing.',
      trapNote: 'Cấu trúc quy định trang trọng là "be to + V"; còn sau "on the verge/brink/point of" phải là danh từ hoặc V-ing (không dùng to-V).',
      signals: ['be to + V', 'be due to + V', 'be bound to + V', 'on the verge/brink of + V-ing', 'was to have + V3']
    },
    'b2-07': {
      domain: 'nouns', x: 120, y: 400, twin: 'c1c2-21',
      formula: 'a/an / the / Ø | Countable vs Uncountable | few vs a few | little vs a little | neither / either / none',
      trapWrong: 'The supplier gave us many useful informations and equipments, so we had little problems.',
      trapRight: 'The supplier gave us a lot of useful information and equipment, so we had few problems.',
      trapNote: 'Information, equipment, advice, furniture, luggage, news là danh từ KHÔNG đếm được (không có -s, không đi với many/a/an). Few + danh từ số nhiều; little + không đếm được.',
      signals: ['information / advice / equipment', 'few (hầu như không) vs a few (một vài)', 'neither of + the + N số nhiều']
    },
    'c1c2-21': {
      domain: 'nouns', x: 350, y: 400, twin: 'b2-07',
      formula: 'Nominalisation (Động/Tính -> Cụm danh từ) | Compound nouns (a three-day delay) | little/few + N vs a little/a few',
      trapWrong: 'We faced a three-days delay, and they analysed how efficient was the warehouse.',
      trapRight: 'We faced a three-day delay, and they conducted an analysis of warehouse efficiency.',
      trapNote: 'Danh từ ghép có gạch nối làm tính từ luôn ở số ít (a forty-foot container, a two-year contract). Văn phong C1–C2 ưu tiên danh từ hóa (nominalisation) để cô đọng.',
      signals: ['a 40-foot container', 'nominalisation (-tion, -ment, -ance)', 'a great deal of / a large number of']
    },
    'b2-11': {
      domain: 'modifiers', x: 120, y: 515, twin: 'c1c2-15',
      formula: 'far/much/slightly + adj-er/more adj | The + comparative..., the + comparative... | so + adj/adv vs such + (a/an) + adj + N',
      trapWrong: 'It was so heavy cargo that the crane was not enough strong to lift it.',
      trapRight: 'It was such heavy cargo that the crane was not strong enough to lift it.',
      trapNote: 'Cargo không đếm được nên dùng "such + adj + N không đếm được" (không có a/an, không dùng so); "enough" luôn đứng SAU tính từ/trạng từ (strong enough) nhưng TRƯỚC danh từ (enough space).',
      signals: ['the more..., the more...', 'so + adj + that', 'such + (a/an) + adj + N + that', 'adj + enough to V']
    },
    'c1c2-15': {
      domain: 'modifiers', x: 350, y: 515, twin: 'b2-11',
      formula: 'OSASCOMP order | Gradable (very/extremely) vs Ungradable (absolutely/utterly) | hard vs hardly, late vs lately',
      trapWrong: 'The warehouse audit result was very spotless, and the team worked hardly all week.',
      trapRight: 'The warehouse audit result was absolutely spotless, and the team worked hard all week.',
      trapNote: 'Tính từ tuyệt đối (spotless, exhausted, furious, essential, impossible) đi với absolutely/utterly/completely chứ không đi với very. Hard (chăm chỉ) khác hẳn hardly (hầu như không).',
      signals: ['absolutely + ungradable adj', 'hard/hardly · late/lately · high/highly', 'the parties concerned / involved']
    },
    'b2-19': {
      domain: 'questions', x: 120, y: 630, twin: null,
      formula: 'Who/What + V (câu hỏi chủ ngữ) | Question tags (Let’s -> shall we, I’m -> aren’t I) | Could you tell me + wh-/if + S + V?',
      trapWrong: 'Could you tell me when will the vessel berth, and nobody called, didn’t they?',
      trapRight: 'Could you tell me when the vessel will berth, and nobody called, did they?',
      trapNote: 'Câu hỏi gián tiếp giữ trật tự xuôi S + V (không đảo trợ động từ lên trước chủ ngữ!). Khi mệnh đề chính có từ phủ định (nobody, rarely, hardly), câu hỏi đuôi phải ở dạng khẳng định.',
      signals: ['Do you know / Could you tell me + wh-/if + S + V', 'Let’s..., shall we?', 'hardly/nobody..., positive tag?']
    },
    'b2-13': {
      domain: 'modals', x: 560, y: 95, twin: 'c1c2-09',
      formula: 'must / can’t + V (suy đoán hiện tại) | must / can’t / might + have + V3 (suy đoán quá khứ) | should(n’t) have + V3 (phê bình)',
      trapWrong: 'The seal is broken; someone must opened the container, and you mustn’t attend if you’re busy.',
      trapRight: 'The seal is broken; someone must have opened the container, and you don’t have to attend if you’re busy.',
      trapNote: 'Suy đoán chuyện đã qua bắt buộc dùng "modal + have + V3" (must have opened, can’t have known). Mustn’t = cấm tuyệt đối; không cần thiết thì dùng don’t have to / needn’t.',
      signals: ['must have V3 (chắc hẳn đã)', 'can’t/couldn’t have V3 (chắc chắn đã không)', 'should have V3 (lẽ ra nên)']
    },
    'c1c2-09': {
      domain: 'modals', x: 770, y: 95, twin: 'b2-13',
      formula: 'needn’t have V3 (đã làm dù thừa) vs didn’t need to V (không cần nên chưa làm) | be bound/supposed/meant to V',
      trapWrong: 'We needn’t have booked air freight, so we cancelled it in time and saved money.',
      trapRight: 'We didn’t need to book air freight, so we stuck with sea freight and saved money.',
      trapNote: 'Needn’t have + V3 nghĩa là ĐÃ lỡ làm việc đó rồi mới biết là không cần; còn didn’t need to + V là biết không cần nên thường đã không làm.',
      signals: ['needn’t have V3 vs didn’t need to V', 'be bound to V', 'be supposed/meant to V', 'dare not V']
    },
    'b2-15': {
      domain: 'passive', x: 560, y: 225, twin: 'c1c2-07',
      formula: 'be + V3 (chia be theo đúng thì) | have / get + something + V3 (nhờ/thuê ai làm) | It is said that... / S + be said to V / to have V3',
      trapWrong: 'The cargo is inspecting right now, and we had our customs broker to clear the goods.',
      trapRight: 'The cargo is being inspected right now, and we had our customs broker clear (or had the goods cleared).',
      trapNote: 'Bị động tiếp diễn phải có "being + V3" (is being inspected). Cấu trúc sai khiến chủ động: have + người + V nguyên mẫu (không to), hoặc get + người + to V; bị động: have/get + vật + V3.',
      signals: ['is/was being + V3', 'have/has been + V3', 'have/get + O (vật) + V3', 'be rumoured/believed to have V3']
    },
    'c1c2-07': {
      domain: 'passive', x: 770, y: 225, twin: 'b2-15',
      formula: 'S + be alleged/thought/known + to be V-ing / to have V3 | need/require + V-ing (= to be V3) | have + sb + V-ing',
      trapWrong: 'The director is rumoured that he resigned last month, and the contract needs to review.',
      trapRight: 'The director is rumoured to have resigned last month, and the contract needs reviewing (or to be reviewed).',
      trapNote: 'Không viết "S + is rumoured that..."; phải chọn 1 trong 2: "It is rumoured that S + V" hoặc "S + is rumoured + to V / to have V3". Sau need/want/require + V-ing mang nghĩa bị động.',
      signals: ['S + be said/reported + to have V3', 'need / require / want + V-ing', 'get + V3 (get damaged/delayed)']
    },
    'b2-21': {
      domain: 'reporting', x: 560, y: 360, twin: 'c1c2-25',
      formula: 'Lùi 1 bậc thì (will -> would, V2 -> had V3) | Đổi trạng từ (tomorrow -> the following day) | Reporting verbs (deny V-ing, advise sb to V)',
      trapWrong: 'She asked me where was the packing list, and the vendor denied to send faulty parts.',
      trapRight: 'She asked me where the packing list was, and the vendor denied sending faulty parts.',
      trapNote: 'Câu hỏi tường thuật KHÔNG đảo to be/trợ động từ lên trước chủ ngữ. Deny, admit, suggest, recommend đi với V-ing (hoặc mệnh đề that), không đi trực tiếp với to-V.',
      signals: ['asked + if/whether/wh- + S + V (lùi thì)', 'the following day / the previous week', 'deny/admit/suggest + V-ing']
    },
    'c1c2-25': {
      domain: 'reporting', x: 770, y: 360, twin: 'b2-21',
      formula: 'accuse sb of V-ing | blame sb for V-ing | congratulate sb on V-ing | whether... or not / whether to V | Khi nào KHÔNG lùi thì',
      trapWrong: 'They insisted on that we pay upfront, and we discussed if to switch carriers.',
      trapRight: 'They insisted on our paying upfront (or insisted that we pay), and we discussed whether to switch carriers.',
      trapNote: 'Giới từ (insist on, apologise for) không đứng trực tiếp trước mệnh đề "that"; dùng V-ing hoặc bỏ giới từ. Trước "to-V" hoặc sau giới từ chỉ được dùng "whether", cấm dùng "if"!',
      signals: ['whether + to-V (không dùng if)', 'preposition + whether', 'insist on V-ing / object to V-ing']
    },
    'b2-17': {
      domain: 'complements', x: 560, y: 495, twin: 'c1c2-23',
      formula: 'enjoy/avoid/mind/suggest + V-ing | afford/manage/agree + to V | remember/stop/regret/try + V-ing vs to V | look forward to + V-ing',
      trapWrong: 'We look forward to hear from you, and please remember locking the warehouse gate before leaving.',
      trapRight: 'We look forward to hearing from you, and please remember to lock the warehouse gate before leaving.',
      trapNote: 'Chữ "to" trong look forward to, object to, be committed to, in addition to là GIỚI TỪ -> cộng V-ing! Remember/forget + to V = nhớ/quên việc PHẢI làm; + V-ing = nhớ/quên việc ĐÃ làm.',
      signals: ['look forward to / object to + V-ing', 'stop to V (dừng lại để) vs stop V-ing (ngừng hẳn)', 'had better + V nguyên mẫu']
    },
    'c1c2-23': {
      domain: 'complements', x: 770, y: 495, twin: 'b2-17',
      formula: 'Mandative Subjunctive: demand/insist/recommend/essential + that + S + (should) + V nguyên mẫu | find/consider + it + adj + to V',
      trapWrong: 'The legal team recommended that the penalty clause is added, and we find difficult to accept Net 90.',
      trapRight: 'The legal team recommended that the penalty clause be added, and we find it difficult to accept Net 90.',
      trapNote: 'Thức giả định C1–C2: sau suggest/recommend/insist/demand/vital/essential + that + S + V nguyên mẫu cho MỌI ngôi (be added, pay, not exceed). Sau find/make/consider cần tân ngữ giả "it" trước adj + to V!',
      signals: ['insist/recommend/essential that S + bare V (be)', 'find/deem/make + it + adj + to V', 'mean to V vs mean V-ing']
    },
    'b2-09': {
      domain: 'conditionals', x: 560, y: 625, twin: 'c1c2-11',
      formula: 'Type 1: If + HTĐ, will V | Type 2: If + QKĐ (were), would V | Type 3: If + had V3, would have V3 | unless / in case / provided that',
      trapWrong: 'We’ll insure the cargo in case it will get damaged, and if we knew the delay earlier, we would rebook.',
      trapRight: 'We’ll insure the cargo in case it gets damaged, and if we had known about the delay earlier, we would have rebooked.',
      trapNote: '"In case" nghĩa là "phòng khi" (chuẩn bị TRƯỚC khi chuyện xảy ra), khác với "if" (khi chuyện xảy ra rồi mới làm), và sau in case dùng thì hiện tại. Giả định trái quá khứ phải dùng loại 3 (had V3).',
      signals: ['unless (= if... not)', 'in case (phòng khi)', 'as/so long as / provided (that)', 'Mixed: If + had V3, would V (now)']
    },
    'c1c2-11': {
      domain: 'conditionals', x: 770, y: 625, twin: 'b2-09',
      formula: 'Should + S + V | Were + S + to V / Were + S + N/Adj | Had + S + (not) V3 | But for / Without + N, S + would (have) V',
      trapWrong: 'Hadn’t the team pre-cleared the documents, customs clearance would drag on until Monday.',
      trapRight: 'Had the team not pre-cleared the documents, customs clearance would have dragged on until Monday.',
      trapNote: 'Trong đảo ngữ câu điều kiện (Should/Were/Had), chữ "not" KHÔNG được viết tắt dính vào trợ động từ (SAI: Hadn’t we..., Were’t it... -> ĐÚNG: Had we not..., Were it not for...).',
      signals: ['Should you require...', 'Were it not for + N', 'Had it not been for + N', 'But for + N', 'Mixed Type 2->3 & 3->2']
    },
    'b2-25': {
      domain: 'conditionals', x: 980, y: 555, twin: 'c1c2-13',
      formula: 'wish + V2/were (trái hiện tại) | wish + had V3 (tiếc quá khứ) | wish + would V (phàn nàn người khác) | Although + S+V vs Despite + N/V-ing',
      trapWrong: 'I wish I would have more time now, and despite of the storm, the vessel berthed safely.',
      trapRight: 'I wish I had more time now, and despite the storm (or in spite of the storm), the vessel berthed safely.',
      trapNote: 'Không dùng "I wish I would..." cho chính bản thân mình! Và tuyệt đối KHÔNG có giới từ "of" sau "despite" (dùng despite + N/V-ing, hoặc in spite of + N/V-ing, hoặc despite the fact that + S + V).',
      signals: ['wish + Past Simple / Past Perfect', 'despite / in spite of + N/V-ing', 'despite the fact that + S+V', 'Adj/Adv + as/though + S + V']
    },
    'c1c2-13': {
      domain: 'conditionals', x: 980, y: 650, twin: 'b2-25',
      formula: 'It’s (high/about) time + S + V2/ed | would rather + S + V2 (hiện tại/tương lai) / had V3 (quá khứ) | as if / as though + lùi thì',
      trapWrong: 'It’s high time we renegotiate freight rates, and I’d rather you don’t disclose our target price.',
      trapRight: 'It’s high time we renegotiated freight rates, and I’d rather you didn’t disclose our target price.',
      trapNote: 'Sau "It’s (high/about) time + S" và "would rather + S (khác chủ ngữ)", động từ phải lùi về QUÁ KHỨ ĐƠN (renegotiated, didn’t disclose) dù đang nói về hiện tại hoặc tương lai!',
      signals: ['It’s high/about time + S + V2', 'would rather + S + V2 / had V3', 'If only + had V3', 'as though + had V3']
    },
    'b2-23': {
      domain: 'clauses', x: 980, y: 310, twin: 'c1c2-17',
      formula: 'who/which/that/whose/where | Non-defining (, which..., cấm dùng that) | Participle: V-ing (chủ động), V3 (bị động), Having V3 (xảy ra trước)',
      trapWrong: 'The port, that handles 60% of cargo, is congested; checking carefully, the B/L had two typos.',
      trapRight: 'The port, which handles 60% of cargo, is congested; checked carefully, the B/L revealed two typos (or Checking carefully, she found two typos).',
      trapNote: 'Sau dấu phẩy (mệnh đề không xác định) hoặc sau giới từ (in which, to whom) CẤM dùng "that". Mệnh đề phân từ đầu câu phải CÙNG CHỦ NGỮ với mệnh đề chính — B/L không tự "checking" được!',
      signals: [', which (thay cho cả mệnh đề trước)', 'all/most/both of whom/which', 'Having + V3, S + V', 'dangling participle check']
    },
    'c1c2-17': {
      domain: 'clauses', x: 980, y: 420, twin: 'b2-23',
      formula: 'whereby / wherein / Prep + which | With + O + V-ing/V3 | so as not to V / for fear of V-ing / lest S (should) V | Much as + S + V',
      trapWrong: 'We double-checked the HS code for not paying penalties, and tired although she was, she finished the report.',
      trapRight: 'We double-checked the HS code so as not to pay penalties (or to avoid paying penalties), and tired as/though she was, she finished the report.',
      trapNote: 'Không dùng "for not V-ing" để chỉ mục đích tiêu cực -> dùng "so as not to V", "in order not to V", hoặc "for fear of V-ing". Đảo tính từ nhượng bộ chỉ dùng với "as" hoặc "though", KHÔNG dùng "although"!',
      signals: ['agreement/system whereby...', 'so as not to V / in order not to V', 'Much as I respect...', 'Adj + as/though + S + V']
    },
    'b2-27': {
      domain: 'inversion', x: 980, y: 95, twin: 'c1c2-19',
      formula: 'Never/Rarely/Seldom/Under no circumstances + Aux + S + V | Hardly had S V3 when S V2 | No sooner had S V3 than S V2 | Not until... + Aux + S + V',
      trapWrong: 'No sooner the container had arrived when customs flagged it, and not until Friday we received the C/O.',
      trapRight: 'No sooner had the container arrived than customs flagged it, and not until Friday did we receive the C/O.',
      trapNote: '2 bẫy lớn nhất: (1) Hardly/Scarcely đi với WHEN, còn No sooner bắt buộc đi với THAN (không dùng when!); (2) Với Not until / Only when / Only after + mệnh đề phụ, ta ĐẢO NGỮ ở mệnh đề CHÍNH phía sau (did we receive)!',
      signals: ['Hardly... when / No sooner... than', 'Under no circumstances + Aux + S + V', 'Not until / Only when... + Aux + S + V', 'a colleague of mine']
    },
    'c1c2-19': {
      domain: 'inversion', x: 980, y: 200, twin: 'b2-27',
      formula: 'Not only + Aux + S + V, but... also | Little did S know... | So + Adj + be + S + that... | Cleft: It is/was X that... | What S + V + is/was...',
      trapWrong: 'Little we knew how volatile rates would become, and what we need are a backup vendor.',
      trapRight: 'Little did we know how volatile rates would become, and what we need is a backup vendor.',
      trapNote: 'Little mang nghĩa phủ định ("hầu như không biết") đứng đầu câu bắt buộc đảo trợ động từ (Little did we know...). Câu chẻ "What + S + V" khi dẫn tới danh từ số ít dùng "is/was".',
      signals: ['Little did S realise/know', 'So + adj + was/is + S + that', 'Such + was/is + N + that', 'It was not until... that S + V2', 'What S + do + is (to) V']
    }
  };

  // 3. Các cạnh liên kết trong Đồ thị Tri thức (Knowledge Graph Edges)
  // type: 'prereq' (Nền tảng B2 -> C1/C2), 'extend' (Mở rộng cấu trúc), 'transform' (Biến đổi tương đương đề thi)
  var EDGES = [
    // Cầu nối trực tiếp B2 -> C1/C2 cùng trục chủ đề
    { from: 'b2-01', to: 'c1c2-01', type: 'prereq', label: 'Nâng cấp sắc thái hiện tại & stative→dynamic' },
    { from: 'b2-03', to: 'c1c2-03', type: 'prereq', label: 'Mở rộng dự định dang dở & quá khứ lịch sự' },
    { from: 'b2-05', to: 'c1c2-05', type: 'prereq', label: 'Cấu trúc be to V, be due/bound to & tương lai trong quá khứ' },
    { from: 'b2-07', to: 'c1c2-21', type: 'prereq', label: 'Từ danh từ cơ bản lên cụm danh từ & danh từ hóa C1' },
    { from: 'b2-11', to: 'c1c2-15', type: 'prereq', label: 'Từ so sánh lên tính từ phân bậc/tuyệt đối & trạng từ' },
    { from: 'b2-13', to: 'c1c2-09', type: 'prereq', label: 'Chuyên sâu modal perfects & needn’t have vs didn’t need to' },
    { from: 'b2-15', to: 'c1c2-07', type: 'prereq', label: 'Bị động tường thuật nâng cao & get/need + V-ing' },
    { from: 'b2-17', to: 'c1c2-23', type: 'prereq', label: 'Bổ ngữ phức, tân ngữ giả it & thức giả định subjunctive' },
    { from: 'b2-21', to: 'c1c2-25', type: 'prereq', label: 'Mẫu động từ tường thuật + giới từ & ngoại lệ lùi thì' },
    { from: 'b2-09', to: 'c1c2-11', type: 'prereq', label: 'Đảo ngữ điều kiện Should/Were/Had & But for/Without' },
    { from: 'b2-25', to: 'c1c2-13', type: 'prereq', label: 'Hệ thống hóa Unreal Time: It’s high time & would rather' },
    { from: 'b2-23', to: 'c1c2-17', type: 'prereq', label: 'Mệnh đề whereby, mục đích tiêu cực & nhượng bộ nâng cao' },
    { from: 'b2-27', to: 'c1c2-19', type: 'prereq', label: 'Đảo ngữ So/Such, Little did... & Câu chẻ Cleft sentences' },

    // Liên kết phụ thuộc dọc trục thời gian & mệnh đề
    { from: 'b2-01', to: 'b2-03', type: 'extend', label: 'Đối chiếu Present Perfect với Past Simple & Past Perfect' },
    { from: 'b2-01', to: 'b2-05', type: 'extend', label: 'Dùng thì hiện tại trong mệnh đề thời gian tương lai' },
    { from: 'b2-05', to: 'b2-09', type: 'extend', label: 'Quy tắc cấm will trong mệnh đề If loại 1 & in case' },
    { from: 'b2-03', to: 'b2-25', type: 'extend', label: 'Dùng hình thức quá khứ để lùi thì cho Wish & Unreal Past' },
    { from: 'b2-09', to: 'b2-25', type: 'extend', label: 'Từ giả định If loại 2/3 sang Wish / If only' },
    { from: 'c1c2-11', to: 'c1c2-13', type: 'extend', label: 'Liên thông giả định trái thực tế với Supposing / What if / High time' },

    // Liên kết biến đổi tương đương (Key Word Transformation Bridges)
    { from: 'b2-19', to: 'b2-21', type: 'transform', label: 'Giữ trật tự S + V trong cả Câu hỏi gián tiếp & Câu hỏi tường thuật' },
    { from: 'b2-19', to: 'c1c2-03', type: 'transform', label: 'Kết hợp Indirect Question + Quá khứ lịch sự (I was wondering if...)' },
    { from: 'b2-21', to: 'b2-15', type: 'transform', label: 'Biến đổi People say that... ↔ It is said that / S is said to...' },
    { from: 'c1c2-25', to: 'c1c2-07', type: 'transform', label: 'Tường thuật khách quan C1: be alleged / rumoured to have V3' },
    { from: 'b2-17', to: 'c1c2-25', type: 'transform', label: 'Động từ tường thuật đi kèm V-ing / giới từ + V-ing (accuse of, deny)' },
    { from: 'c1c2-11', to: 'b2-27', type: 'transform', label: 'Đảo ngữ điều kiện (Had/Were/Should) ↔ Đảo ngữ nhấn mạnh' },
    { from: 'b2-11', to: 'c1c2-19', type: 'transform', label: 'Biến đổi so... that / such... that sang Đảo ngữ So/Such đầu câu' },
    { from: 'b2-25', to: 'c1c2-17', type: 'transform', label: 'Biến đổi Although/Despite ↔ Much as / Adj + as/though + S + V' },
    { from: 'b2-23', to: 'c1c2-21', type: 'transform', label: 'Rút gọn mệnh đề quan hệ sang Cụm phân từ & Danh từ hóa (Nominalisation)' },
    { from: 'b2-13', to: 'c1c2-11', type: 'transform', label: 'Dùng Modal Perfects (could/might have V3) trong kết quả Điều kiện loại 3' }
  ];

  // 4. 18 Quy tắc Chẩn đoán Lỗi Ngữ pháp Chuyên sâu (AI Error Diagnosis Engine)
  var ERROR_RULES = [
    {
      id: 'WILL_IN_TIME_IF',
      title: 'Dùng "will" trong mệnh đề thời gian / điều kiện',
      unit: 'b2-05', related: ['b2-09'],
      desc: 'Ảnh hưởng dịch từng chữ "sẽ" từ tiếng Việt: trong mệnh đề bắt đầu bằng if, unless, in case, when, as soon as, until, once, by the time (chỉ tương lai), tiếng Anh dùng thì HIỆN TẠI, không dùng will.',
      fixTip: 'Đổi "will + V" trong mệnh đề phụ thành Hiện tại đơn (V/Vs-es) hoặc Hiện tại hoàn thành (have/has V3).',
      checkFree: function (s) {
        var m = s.match(/\b(as soon as|until|till|once|by the time|in case|unless)\s+(?:[a-z]+\s+){1,4}will\s+([a-z]+)/i) ||
                s.match(/\bif\s+(?:I|you|we|they|he|she|it|the\s+[a-z]+|our\s+[a-z]+|this\s+[a-z]+)\s+will\s+(?!be\s+so\s+kind)([a-z]+)/i);
        return m ? { hit: m[0], fix: 'Bỏ "will" sau "' + m[1] + '", chia động từ "' + m[2] + '" ở thì hiện tại đơn.' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /\bwill\b/i.test(given) && !/\bwill\b/i.test(ans) && /\b(if|unless|in case|as soon as|until|by the time|when|once|mệnh đề thời gian|mệnh đề if)\b/i.test(q + ' ' + (this._why || ''));
      }
    },
    {
      id: 'STATIVE_CONTINUOUS',
      title: 'Chia tiếp diễn (-ing) với động từ trạng thái (Stative Verbs)',
      unit: 'b2-01', related: ['c1c2-01'],
      desc: 'Các động từ chỉ nhận thức, sở hữu, cấu tạo (understand, know, believe, belong, consist of, own, seem, need) không chia ở thì tiếp diễn khi mang nghĩa trạng thái.',
      fixTip: 'Chuyển từ am/is/are + V-ing về Hiện tại đơn (V / V-s/es) hoặc Hiện tại hoàn thành đơn.',
      checkFree: function (s) {
        var m = s.match(/\b(am|is|are|was|were|been)\s+(understanding|knowing|believing|belonging|consisting|owning|preferring|needing|seeming)\b/i);
        return m ? { hit: m[0], fix: '"' + m[2] + '" là động từ trạng thái (stative verb) — hãy đổi về thì đơn (ví dụ: understand / consists / belongs).' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /\b(am|is|are|was|were|been)\s+[a-z]+ing\b/i.test(given) && /stative|trạng thái/i.test(this._why || '');
      }
    },
    {
      id: 'PERFECT_WITH_PAST_TIME',
      title: 'Dùng Hiện tại hoàn thành với mốc quá khứ đã khép lại',
      unit: 'b2-01', related: ['b2-03'],
      desc: 'Khi câu có mốc thời gian quá khứ xác định (yesterday, last week, in 2022, two days ago), bắt buộc dùng Quá khứ đơn (Past Simple), không dùng have/has + V3.',
      fixTip: 'Bỏ have/has và chia động từ ở cột 2 (Past Simple: V2/-ed).',
      checkFree: function (s) {
        var m = s.match(/\b(have|has)\s+[a-z]+(?:ed|en|t|ne)\b[^.?!]*\b(yesterday|last\s+(?:night|week|month|year|quarter)|in\s+(?:19|20)\d\d|\d+\s+(?:days?|hours?|weeks?|months?|years?)\s+ago)\b/i);
        return m ? { hit: m[0], fix: 'Câu có mốc quá khứ đã đóng ("' + m[2] + '") nên phải dùng Quá khứ đơn thay vì "' + m[1] + ' + V3".' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /\b(have|has)\s+/i.test(given) && !/\b(have|has)\s+/i.test(ans) && /(yesterday|ago|last |in 20|in 19|quá khứ đơn|past simple)/i.test(q + ' ' + (this._why || ''));
      }
    },
    {
      id: 'INVERSION_ORDER',
      title: 'Quên đảo trợ động từ hoặc dùng sai cặp Hardly...when / No sooner...than',
      unit: 'b2-27', related: ['c1c2-19', 'c1c2-11'],
      desc: 'Khi trạng từ phủ định/giới hạn (Never, Rarely, Seldom, Little, Under no circumstances, Hardly, No sooner) đứng đầu câu, phải đảo trợ động từ lên trước chủ ngữ (Aux + S + V). Đặc biệt: No sooner đi với THAN, Hardly/Scarcely đi với WHEN.',
      fixTip: 'Kiểm tra công thức: [Cụm phủ định] + [do/does/did/have/had/modal] + [Chủ ngữ] + [Động từ chính]. Với Not until / Only when, đảo ở mệnh đề chính phía sau!',
      checkFree: function (s) {
        var m1 = s.match(/\bno\s+sooner\b[^.?!]*\bwhen\b/i);
        if (m1) return { hit: m1[0], fix: '"No sooner" bắt buộc đi với liên từ "than" (không dùng "when").' };
        var m2 = s.match(/^\s*(Never|Rarely|Seldom|Under no circumstances|Little|Hardly|No sooner)\s+(I|we|you|they|he|she|it|the\s+[a-z]+)\s+(have|had|did|do|does|can|will|[a-z]+ed)\b/i);
        return m2 ? { hit: m2[0], fix: 'Sau "' + m2[1] + '" đứng đầu câu phải đảo trợ động từ (did/have/had/will...) lên TRƯỚC chủ ngữ "' + m2[2] + '".' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /đảo ngữ|inversion|no sooner|hardly|not until|under no circumstances|little did/i.test(q + ' ' + (this._why || ''));
      }
    },
    {
      id: 'DESPITE_ALTHOUGH_TRAP',
      title: 'Nhầm cấu trúc Despite / In spite of / Although',
      unit: 'b2-25', related: ['c1c2-17'],
      desc: 'Lỗi rất phổ biến: thêm "of" sau "despite" (despite of), dùng "although... but..." trong cùng một câu, hoặc đặt mệnh đề S+V trực tiếp sau despite mà thiếu "the fact that".',
      fixTip: 'Despite + N/V-ing (KHÔNG có of) = In spite of + N/V-ing = Despite the fact that + S + V = Although + S + V (KHÔNG có but ở vế sau).',
      checkFree: function (s) {
        if (/\bdespite\s+of\b/i.test(s)) return { hit: 'despite of', fix: 'Bỏ "of" sau "despite" (viết "despite + N/V-ing" hoặc đổi thành "in spite of").' };
        if (/\b(although|even though|though)\b[^.?!]+,\s*but\b/i.test(s)) return { hit: 'Although ..., but', fix: 'Trong tiếng Anh không dùng cả "Although" và "but" trong cùng một câu — hãy bỏ "but".' };
        return null;
      },
      matchAttempt: function (q, given, ans) {
        return /\bdespite\s+of\b/i.test(given) || (/despite|in spite of|although|nhượng bộ/i.test(this._why || ''));
      }
    },
    {
      id: 'USED_TO_CONFUSION',
      title: 'Nhầm lẫn used to + V và be/get used to + V-ing',
      unit: 'b2-03', related: ['c1c2-03', 'b2-17'],
      desc: '"used to + V nguyên mẫu" là thói quen/trạng thái đã chấm dứt trong quá khứ; còn "be/get used to + V-ing / Danh từ" là đã quen / đang dần quen với việc gì.',
      fixTip: 'Nếu phía trước có am/is/are/was/were/get/become + used to -> bắt buộc theo sau là V-ing hoặc Danh từ!',
      checkFree: function (s) {
        var m = s.match(/\b(am|is|are|was|were|get|getting|got|become)\s+used\s+to\s+(work|wake|drive|live|deal|use|handle|speak|get|make|take)\b/i);
        return m ? { hit: m[0], fix: 'Sau "' + m[1] + ' used to" (quen với việc gì), chữ "to" là giới từ nên phải dùng dạng V-ing ("' + m[2].replace(/e$/, '') + 'ing").' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /used to/i.test(q + ' ' + ans + ' ' + (this._why || ''));
      }
    },
    {
      id: 'PREP_TO_GERUND',
      title: 'Dùng V nguyên mẫu sau giới từ "to" (look forward to, object to...) hoặc động từ + V-ing',
      unit: 'b2-17', related: ['c1c2-23', 'c1c2-25'],
      desc: 'Trong các cụm look forward to, object to, be committed to, in addition to, with a view to, chữ "to" là GIỚI TỪ nên theo sau phải là V-ing! Ngoài ra các động từ deny, admit, avoid, suggest, mind cũng đi với V-ing.',
      fixTip: 'Đổi động từ nguyên mẫu sang V-ing sau giới từ "to" và nhóm động từ avoid / suggest / deny / mind / consider.',
      checkFree: function (s) {
        var m = s.match(/\b(look(?:ing)?\s+forward\s+to|object(?:ed)?\s+to|committed\s+to|with\s+a\s+view\s+to)\s+(hear|receive|meet|work|see|discuss|sign|finalize|send|pay)\b/i);
        if (m) return { hit: m[0], fix: 'Trong cụm "' + m[1] + '", "to" là giới từ nên phải dùng "' + m[2].replace(/e$/, '') + 'ing".' };
        var m2 = s.match(/\b(suggest|suggested|recommend|recommended|avoid|denied|deny|admit|admitted|enjoy)\s+to\s+([a-z]+)\b/i);
        return m2 ? { hit: m2[0], fix: 'Sau "' + m2[1] + '" không dùng "to + V"; hãy dùng V-ing ("' + m2[2].replace(/e$/, '') + 'ing") hoặc mệnh đề "that + S + (should) + V".' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /look forward to|v-ing|gerund|to-infinitive|nguyên mẫu/i.test(this._why || '');
      }
    },
    {
      id: 'SUBJUNCTIVE_MANDATIVE',
      title: 'Quên thức giả định (Mandative Subjunctive) ở trình độ C1–C2',
      unit: 'c1c2-23', related: ['c1c2-25'],
      desc: 'Sau các động từ/tính từ mang tính yêu cầu, đề xuất, cấp thiết (insist, demand, recommend, suggest, propose, vital, essential, imperative) + that + Chủ ngữ, động từ luôn ở dạng NGUYÊN MẪU (bare infinitive: be, pay, not exceed) cho mọi ngôi và mọi thì!',
      fixTip: 'Dùng động từ nguyên mẫu không chia (ví dụ: "that the vendor be notified", "that she sign", phủ định: "that he not delay").',
      checkFree: function (s) {
        var m = s.match(/\b(essential|vital|imperative|crucial|insist(?:ed)?|demand(?:ed)?|recommend(?:ed)?)\s+that\s+(?:the\s+[a-z]+|he|she|it)\s+(is|was|are|were|pays|signs|sends|arrives|has)\b/i);
        return m ? { hit: m[0], fix: 'Cấu trúc thức giả định (mandative subjunctive): sau "' + m[1] + ' that + S", dùng động từ nguyên mẫu (ví dụ đổi "' + m[2] + '" thành "be" hoặc bỏ "-s").' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /subjunctive|giả định.*nguyên mẫu|essential that|recommend that|insist that/i.test(q + ' ' + (this._why || ''));
      }
    },
    {
      id: 'MODAL_PERFECT_PAST',
      title: 'Dùng thiếu "have + V3" khi suy đoán/phê bình quá khứ, hoặc nhầm needn’t have',
      unit: 'b2-13', related: ['c1c2-09'],
      desc: 'Khi suy đoán hoặc nhận xét về một sự việc ĐÃ XẢY RA trong quá khứ, động từ khuyết thiếu phải đi với "have + V3" (must have left, can’t have known, should have checked, needn’t have worried).',
      fixTip: 'Công thức suy đoán/phê bình quá khứ: [must / can’t / might / should / needn’t] + have + V3/ed.',
      checkFree: function (s) {
        var m = s.match(/\b(must|should|could|might|can't|cannot|needn't)\s+(went|saw|took|came|left|knew|did|made|sent|paid|forgot|lost|had\s+went)\b/i);
        return m ? { hit: m[0], fix: 'Sau động từ khuyết thiếu "' + m[1] + '" không bao giờ cộng trực tiếp V2; để nói về quá khứ hãy dùng "' + m[1] + ' + have + V3".' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /\b(must|can't|couldn't|should|shouldn't|might|may|needn't|ought to)\s+have\b/i.test(ans) || /modal perfect|suy đoán.*quá khứ|needn't have/i.test(this._why || '');
      }
    },
    {
      id: 'INDIRECT_REPORTED_QUESTION_ORDER',
      title: 'Đảo trợ động từ sai trong Câu hỏi gián tiếp / Câu hỏi tường thuật',
      unit: 'b2-19', related: ['b2-21', 'c1c2-25'],
      desc: 'Sau "Could you tell me...", "Do you know...", "I wonder...", "She asked me..." + từ để hỏi (where/when/what/if/whether), mệnh đề phía sau không còn là câu hỏi trực tiếp nên PHẢI GIỮ TRẬT TỰ XUÔI (Chủ ngữ + Động từ), bỏ trợ động từ do/does/did!',
      fixTip: 'Đặt Chủ ngữ ngay sau từ để hỏi rồi mới tới động từ (ví dụ: "...when the vessel will arrive", "...where the invoice is").',
      checkFree: function (s) {
        var m = s.match(/\b(could you tell me|do you know|i wonder|i was wondering|asked(?:\s+me|\s+us)?)\s+(where|when|why|how|what\s+time)\s+(is|are|was|were|will|can|did|does|do|has|have)\s+(the\s+[a-z]+|he|she|it|they|we|you)\b/i);
        return m ? { hit: m[0], fix: 'Câu hỏi gián tiếp/tường thuật phải giữ trật tự xuôi S + V: đưa "' + m[4] + '" lên trước "' + m[3] + '" (hoặc bỏ do/does/did rồi chia động từ chính).' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /gián tiếp|indirect question|câu hỏi tường thuật|reported question|trật tự.*chủ ngữ/i.test(this._why || '');
      }
    },
    {
      id: 'UNREAL_TIME_BACKSHIFT',
      title: 'Chưa lùi thì trong cấu trúc Giả định (Wish, If only, It’s high time, Would rather)',
      unit: 'b2-25', related: ['c1c2-13', 'b2-09'],
      desc: 'Các cấu trúc ước muốn/giả định trái thực tế luôn lùi 1 bậc thì so với thời điểm thật: trái hiện tại dùng Quá khứ đơn (V2 / were); trái quá khứ dùng Quá khứ hoàn thành (had + V3). Đặc biệt: "It’s high time + S + V2" và "would rather + S + V2".',
      fixTip: 'Đổi động từ hiện tại sau wish / It’s high time / would rather + S sang Quá khứ đơn (hoặc had + V3 nếu việc đã qua).',
      checkFree: function (s) {
        var m = s.match(/\b(it's\s+(?:high\s+|about\s+)?time|i'd\s+rather|i\s+would\s+rather)\s+(we|you|they|he|she|the\s+[a-z]+)\s+(review|start|renegotiate|send|pay|stop|don't|do\s+not|is|are)\b/i);
        return m ? { hit: m[0], fix: 'Sau "' + m[1] + ' + chủ ngữ", động từ phải lùi về Quá khứ đơn (ví dụ: didn\'t / were / V-ed) để chỉ điều cần làm ngay ở hiện tại.' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /wish|if only|high time|about time|would rather|would sooner|as if|as though|giả định/i.test(q + ' ' + (this._why || ''));
      }
    },
    {
      id: 'UNCOUNTABLE_ARTICLE_QUANTIFIER',
      title: 'Lỗi Danh từ không đếm được, Mạo từ (a/an/the) và Lượng từ (few/little)',
      unit: 'b2-07', related: ['c1c2-21'],
      desc: 'Người Việt rất dễ thêm "-s" hoặc "a/an/many/few" trước các danh từ không đếm được như information, advice, equipment, furniture, luggage, progress, research, damage, cargo.',
      fixTip: 'Bỏ "-s" và bỏ "a/an"; nếu muốn đếm hãy dùng "a piece of advice/information", "an item of equipment", "a shipment of cargo", và đi với much / a little / a great deal of.',
      checkFree: function (s) {
        var m = s.match(/\b(informations|advices|equipments|furnitures|luggages|baggages|researches|knowleges|an?\s+(?:information|advice|equipment|furniture|luggage|research))\b/i);
        return m ? { hit: m[0], fix: '"' + m[1] + '" sai vì đây là danh từ không đếm được — không thêm "-s" và không dùng "a/an" trực tiếp (dùng some / a piece of...).' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /không đếm được|uncountable|mạo từ|article|quantifier|lượng từ|few|little/i.test(this._why || '');
      }
    },
    {
      id: 'PASSIVE_CAUSATIVE_STRUCTURE',
      title: 'Thiếu/sai dạng "be + V3" trong Bị động hoặc cấu trúc Sai khiến (have/get sth done)',
      unit: 'b2-15', related: ['c1c2-07'],
      desc: 'Khi chủ ngữ chịu tác động, câu phải có đủ [be (chia đúng thì) + V3]; với bị động tiếp diễn cần "being + V3", hoàn thành cần "been + V3". Trong cấu trúc nhờ vả bị động: have/get + Vật + V3 (không dùng to-V).',
      fixTip: 'Kiểm tra chủ ngữ là người thực hiện hay vật chịu tác động; nếu là vật trong have/get + O + ___, luôn dùng V3 (past participle).',
      checkFree: function (s) {
        var m = s.match(/\b(have|had|get|got|getting|having)\s+(?:the|our|my|this)\s+(?:cargo|container|invoice|contract|report|machine|goods|documents?)\s+to\s+(?:be\s+)?([a-z]+)\b/i);
        return m ? { hit: m[0], fix: 'Cấu trúc sai khiến bị động là "' + m[1] + ' + vật + V3" (bỏ "to", đổi "' + m[2] + '" sang quá khứ phân từ V3/ed).' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /bị động|passive|causative|sai khiến|nhờ vả|rumoured to|said to/i.test(this._why || '');
      }
    },
    {
      id: 'PARTICIPLE_RELATIVE_CLAUSE',
      title: 'Lỗi Mệnh đề quan hệ (dùng that sau dấu phẩy) hoặc Mệnh đề phân từ lệch chủ ngữ',
      unit: 'b2-23', related: ['c1c2-17'],
      desc: 'Hai bẫy lớn: (1) Dùng "that" sau dấu phẩy hoặc sau giới từ (phải dùng which/whom); (2) Dùng V-ing ở mệnh đề phân từ đầu câu khi chủ ngữ mệnh đề chính chịu tác động bị động (phải dùng V3 hoặc Having been + V3).',
      fixTip: 'Sau dấu phẩy hoặc giới từ -> đổi that thành which/whom. Đầu câu rút gọn: chủ động dùng V-ing / Having V3; bị động dùng V3 / Having been V3.',
      checkFree: function (s) {
        var m = s.match(/,\s*that\s+(?:is|are|was|were|has|have|handles|makes|can|will)\b/i) || s.match(/\b(in|on|at|for|with|to|from|by|of)\s+that\b/i);
        return m ? { hit: m[0], fix: 'Không dùng đại từ quan hệ "that" sau dấu phẩy (mệnh đề không xác định) hoặc trực tiếp sau giới từ — hãy dùng "which" (hoặc "whom" cho người).' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /mệnh đề quan hệ|relative|phân từ|participle|whereby/i.test(this._why || '');
      }
    },
    {
      id: 'SO_SUCH_COMPARISON_MODIFIER',
      title: 'Nhầm lẫn So / Such / Too / Enough hoặc Tính từ tuyệt đối (Ungradable)',
      unit: 'b2-11', related: ['c1c2-15'],
      desc: 'So + adj/adv; Such + (a/an) + adj + Danh từ (nhưng so much/many/few/little + N!). Với tính từ tuyệt đối C1–C2 (exhausted, spotless, impossible, furious, essential), dùng absolutely/utterly thay vì very.',
      fixTip: 'Có danh từ đi kèm sau tính từ -> dùng SUCH (trừ much/many/few/little dùng SO). Đứng trước enough là adj/adv; đứng sau enough là danh từ.',
      checkFree: function (s) {
        var m = s.match(/\bvery\s+(exhausted|spotless|furious|impossible|essential|freezing|enormous|tiny|terrified)\b/i);
        if (m) return { hit: m[0], fix: '"' + m[1] + '" là tính từ tuyệt đối (ungradable adjective) nên không đi với "very" — hãy dùng "absolutely / completely / utterly ' + m[1] + '".' };
        var m2 = s.match(/\benough\s+(fast|strong|cheap|reliable|competitive|flexible|early|quick)\b/i);
        return m2 ? { hit: m2[0], fix: '"Enough" phải đứng SAU tính từ/trạng từ: đổi thành "' + m2[1] + ' enough".' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /so sánh|comparative|superlative|\bso\b.*\bsuch\b|enough|ungradable|phân bậc|trạng từ/i.test(this._why || '');
      }
    },
    {
      id: 'CONDITIONALS_INVERTED_NOT',
      title: 'Sai cấu trúc Câu điều kiện hỗn hợp hoặc viết tắt "not" trong đảo ngữ điều kiện',
      unit: 'c1c2-11', related: ['b2-09'],
      desc: 'Câu điều kiện hỗn hợp kết hợp nguyên nhân quá khứ (If + had V3) với kết quả hiện tại (would + V), hoặc bản chất hiện tại (If + V2/were) với kết quả quá khứ (would have V3). Trong đảo ngữ Had/Were/Should, cấm viết tắt Hadn’t/Weren’t!',
      fixTip: 'Kiểm tra dấu hiệu thời gian ở từng vế (yesterday vs now/today) để chọn Mixed Conditional; viết tách "Had we not..." / "Were it not for...".',
      checkFree: function (s) {
        var m = s.match(/^\s*(Hadn't|Weren't|Shouldn't)\s+(we|you|they|he|she|it|the\s+[a-z]+)\b/i);
        return m ? { hit: m[0], fix: 'Trong đảo ngữ câu điều kiện không được viết tắt "n\'t" ở đầu câu — hãy tách thành "' + m[1].replace(/n't/i, '') + ' ' + m[2] + ' not...".' } : null;
      },
      matchAttempt: function (q, given, ans) {
        return /mixed conditional|điều kiện hỗn hợp|were it not|had it not|but for|should you/i.test(q + ' ' + ans + ' ' + (this._why || ''));
      }
    },
    {
      id: 'CAMBRIDGE_KEYWORD_MISSING',
      title: 'Thiếu từ khóa bắt buộc hoặc biến đổi từ khóa trong bài Viết lại câu',
      unit: null, related: [],
      desc: 'Trong dạng bài Key Word Transformation (Cambridge B2 First / C1 Advanced / C2 Proficiency), từ khóa IN HOA phải được GIỮ NGUYÊN 100% không thêm bớt đuôi, và tổng số từ điền vào chỗ trống phải nằm trong giới hạn (B2: 2–5 từ, C1–C2: 3–8 từ).',
      fixTip: 'Luôn kiểm tra xem đáp án đã chứa nguyên vẹn từ khóa cho sẵn chưa và không vượt quá số từ quy định.',
      checkFree: function () { return null; },
      matchAttempt: function (q, given, ans, qObj) {
        if (qObj && qObj.t === 'rewrite' && qObj.key) {
          return String(given || '').toLowerCase().indexOf(qObj.key.toLowerCase()) < 0;
        }
        return false;
      }
    }
  ];

  // 5. Khung Sinh Bài Tập Thích Ứng Động (Parametric Exercise Generator Blueprints)
  // Sinh câu hỏi mới 100% theo chuyên đề yếu & bối cảnh người học ưa thích (logistics / business / general)
  var BLUEPRINTS = [
    {
      domain: 'tenses', unit: 'b2-05', level: 'b2', concept: 'Thì hiện tại trong mệnh đề thời gian',
      make: function (theme, pick) {
        var ctx = {
          logistics: [
            ['Our finance desk will release the wire transfer', 'the carrier', 'upload', 'uploads', 'will upload', 'uploaded', 'is uploading', 'the signed bill of lading'],
            ['The truck driver will wait at gate C', 'the warehouse supervisor', 'confirm', 'confirms', 'will confirm', 'confirmed', 'confirming', 'the unloading bay']
          ],
          business: [
            ['The board will announce the annual budget', 'the audit team', 'complete', 'completes', 'will complete', 'completed', 'completing', 'the Q4 review'],
            ['We cannot publish the press release', 'our legal counsel', 'approve', 'approves', 'will approve', 'approved', 'approving', 'the final draft']
          ],
          general: [
            ['Minh will call his parents immediately', 'his train', 'reach', 'reaches', 'will reach', 'reached', 'reaching', 'Da Nang station'],
            ['Please keep the oven door shut', 'the timer', 'go off', 'goes off', 'will go off', 'went off', 'going off', 'in twenty minutes']
          ]
        }[theme];
        var r = pick(ctx), conj = pick(['as soon as', 'once', 'until']);
        return {
          t: 'mc', unit: 'b2-05', generated: true,
          q: r[0] + ' ' + conj + ' ' + r[1] + ' ___ ' + r[7] + '.',
          opts: [r[4], r[3], r[5], r[6]], a: 1,
          why: 'Trong mệnh đề chỉ thời gian tương lai bắt đầu bằng **' + conj + '**, ta dùng **hiện tại đơn** (*' + r[3] + '*), tuyệt đối không dùng *will*.'
        };
      }
    },
    {
      domain: 'tenses', unit: 'c1c2-01', level: 'c1c2', concept: 'Stative vs Dynamic & Emphatic do',
      make: function (theme, pick) {
        var items = {
          logistics: [
            { q: 'Sửa lỗi: Although our forwarder rarely answers late emails, they [does send] accurate vessel tracking every morning.', a: ['do send'], why: 'Chủ ngữ *they* đi với trợ động từ nhấn mạnh **do + V nguyên mẫu** (*do send*), không dùng *does*.' },
            { q: 'Sửa lỗi: Each export pallet [is weighing] 720 kilograms according to the certified packing list.', a: ['weighs'], why: 'Khi chỉ trọng lượng cố định (trạng thái), *weigh* là **stative verb** nên chia hiện tại đơn **weighs**.' }
          ],
          business: [
            { q: 'Sửa lỗi: Our team lead is normally patient, so nobody knows why she [is] so dismissive during today’s briefing.', a: ['is being'], why: 'Cấu trúc **is being + tính từ** diễn tả hành xử tạm thời khác hẳn tính cách thường ngày (*normally patient*).' },
            { q: 'Sửa lỗi: You may doubt small software subscriptions matter, but those fees really [does add] up over a year.', a: ['do add'], why: 'Trợ động từ nhấn mạnh với chủ ngữ số nhiều *those fees* là **do + V nguyên mẫu** (*do add*).' }
          ],
          general: [
            { q: 'Sửa lỗi: Lan [is knowing] almost every shortcut through District 1 because she grew up there.', a: ['knows'], why: '*Know* là động từ trạng thái (**stative verb**), không chia ở thì tiếp diễn -> dùng **knows**.' }
          ]
        }[theme];
        var x = pick(items);
        return { t: 'gap', unit: 'c1c2-01', generated: true, q: x.q, a: x.a, why: x.why };
      }
    },
    {
      domain: 'modals', unit: 'c1c2-09', level: 'c1c2', concept: 'Phân biệt needn’t have V3 và didn’t need to V',
      make: function (theme, pick) {
        var items = {
          logistics: [
            { q: 'We paid extra to air-freight the spare valves, only to find the plant already had spares in stock.', key: 'NEED', lead: 'We ___ the spare valves by air because the plant already had spares in stock.', a: ["needn't have shipped", "need not have shipped", "needn't have sent", "need not have sent"], why: 'Việc gửi hàng không **đã thực sự diễn ra** dù không cần thiết, nên dùng **needn’t have + V3**.' },
            { q: 'Because customs granted green-channel clearance, it was unnecessary for our broker to open the crates, so he drove straight out.', key: 'NEED', lead: 'Our broker ___ the crates because customs granted green-channel clearance.', a: ["didn't need to open", "did not need to open"], why: 'Người khai hải quan biết không cần nên **đã không mở thùng** -> dùng **didn’t need to + V**.' }
          ],
          business: [
            { q: 'Hoa printed forty colour copies of the slide deck, but the client asked for a digital PDF instead.', key: 'NEED', lead: 'Hoa ___ forty colour copies of the slide deck.', a: ["needn't have printed", "need not have printed"], why: 'Hành động in 40 bản **đã lỡ làm rồi** mới biết là thừa -> dùng **needn’t have + V3**.' }
          ],
          general: [
            { q: 'Nam cooked a huge dinner for six guests, not knowing they had already eaten on the train.', key: 'NEED', lead: 'Nam ___ such a huge dinner for the guests.', a: ["needn't have cooked", "need not have cooked"], why: 'Nam **đã nấu xong rồi** mới biết khách đã ăn -> dùng **needn’t have + V3**.' }
          ]
        }[theme];
        var x = pick(items);
        return { t: 'rewrite', unit: 'c1c2-09', generated: true, q: x.q, key: x.key, lead: x.lead, a: x.a, why: x.why };
      }
    },
    {
      domain: 'conditionals', unit: 'c1c2-11', level: 'c1c2', concept: 'Đảo ngữ câu điều kiện (Should / Were / Had)',
      make: function (theme, pick) {
        var items = {
          logistics: [
            { q: 'If our procurement team had not qualified a backup supplier, the assembly line would have halted last week.', key: 'HAD', lead: '___ a backup supplier, the assembly line would have halted last week.', a: ['Had our procurement team not qualified'], why: 'Đảo ngữ điều kiện loại 3 phủ định: **Had + Chủ ngữ + not + V3** (tuyệt đối không viết tắt *Hadn’t*).' },
            { q: 'If you require a detailed landed-cost breakdown, please contact our sourcing desk.', key: 'SHOULD', lead: '___ a detailed landed-cost breakdown, please contact our sourcing desk.', a: ['Should you require'], why: 'Đảo ngữ điều kiện loại 1 lịch sự trong giao tiếp thương mại: **Should + S + V nguyên mẫu**.' }
          ],
          business: [
            { q: 'If the board were to reject the expansion proposal, we would focus on reducing overhead costs.', key: 'WERE', lead: '___ the expansion proposal, we would focus on reducing overhead costs.', a: ['Were the board to reject'], why: 'Đảo ngữ điều kiện loại 2 giả định tương lai ít khả năng: **Were + S + to V**.' }
          ],
          general: [
            { q: 'If it had not been for the lifeguard’s quick reaction, the swimmer would have been in danger.', key: 'HAD', lead: '___ the lifeguard’s quick reaction, the swimmer would have been in danger.', a: ['Had it not been for'], why: 'Cấu trúc đảo ngữ điều kiện loại 3 kinh điển: **Had it not been for + cụm danh từ** (= *But for*).' }
          ]
        }[theme];
        var x = pick(items);
        return { t: 'rewrite', unit: 'c1c2-11', generated: true, q: x.q, key: x.key, lead: x.lead, a: x.a, why: x.why };
      }
    },
    {
      domain: 'conditionals', unit: 'c1c2-13', level: 'c1c2', concept: 'Thời giả định: It’s high time & would rather',
      make: function (theme, pick) {
        var items = {
          logistics: [
            ['It is high time our warehouse ___ barcode scanning to eliminate manual counting errors.', ['adopts', 'adopted', 'will adopt', 'has adopted'], 1, 'Sau **It is (high/about) time + chủ ngữ**, động từ lùi về **quá khứ đơn** (*adopted*) để nhấn mạnh việc lẽ ra nên làm ngay.'],
            ['I would rather the supplier ___ our target ceiling price to third-party brokers.', ['does not disclose', 'will not disclose', 'did not disclose', 'not disclose'], 2, 'Cấu trúc **would rather + S (khác chủ ngữ) + quá khứ đơn** (*did not disclose*) diễn tả mong muốn ở hiện tại/tương lai.']
          ],
          business: [
            ['It’s about time the marketing and sales teams ___ their quarterly revenue forecasts.', ['aligned', 'align', 'have aligned', 'will align'], 0, 'Sau **It’s about time + S**, luôn dùng **quá khứ đơn** (*aligned*).']
          ],
          general: [
            ['Lan acts as though she ___ every street in Kyoto, even though this is her first trip.', ['knows', 'knew', 'will know', 'has known'], 1, 'Giả định không có thật ở hiện tại sau **as though / as if** dùng thì **quá khứ đơn** (*knew*).']
          ]
        }[theme];
        var r = pick(items);
        return { t: 'mc', unit: 'c1c2-13', generated: true, q: r[0], opts: r[1], a: r[2], why: r[3] };
      }
    },
    {
      domain: 'passive', unit: 'c1c2-07', level: 'c1c2', concept: 'Bị động tường thuật khách quan & Causatives',
      make: function (theme, pick) {
        var items = {
          logistics: [
            { q: 'Industry analysts report that the shipping alliance diverted twelve vessels around the cape last month.', key: 'REPORTED', lead: 'The shipping alliance ___ twelve vessels around the cape last month.', a: ['is reported to have diverted'], why: 'Tường thuật ở hiện tại (*report*) nhưng hành động *diverted* xảy ra ở quá khứ -> **is reported + to have + V3**.' },
            { q: 'We must arrange for an independent surveyor to inspect the wet cartons before filing a claim.', key: 'HAVE', lead: 'We must ___ by an independent surveyor before filing a claim.', a: ['have the wet cartons inspected'], why: 'Thể sai khiến bị động: **have + tân ngữ chỉ vật + V3** (*have the wet cartons inspected*).' }
          ],
          business: [
            { q: 'People believe that the former CFO negotiated the merger behind closed doors.', key: 'BELIEVED', lead: 'The former CFO ___ the merger behind closed doors.', a: ['is believed to have negotiated'], why: 'Bị động tường thuật cho sự việc đã hoàn tất trong quá khứ: **S + is believed + to have + V3**.' }
          ],
          general: [
            { q: 'Journalists allege that the gallery bought two forged paintings in 2021.', key: 'ALLEGED', lead: 'The gallery ___ two forged paintings in 2021.', a: ['is alleged to have bought', 'is alleged to have purchased'], why: 'Hành động mua xảy ra trước thời điểm tường thuật -> dùng nguyên mẫu hoàn thành **to have + V3**.' }
          ]
        }[theme];
        var x = pick(items);
        return { t: 'rewrite', unit: 'c1c2-07', generated: true, q: x.q, key: x.key, lead: x.lead, a: x.a, why: x.why };
      }
    },
    {
      domain: 'complements', unit: 'c1c2-23', level: 'c1c2', concept: 'Thức giả định (Mandative Subjunctive) & Tân ngữ giả it',
      make: function (theme, pick) {
        var items = {
          logistics: [
            ['Our compliance charter requires that every new vendor ___ a factory audit before receiving a PO.', ['undergoes', 'undergo', 'underwent', 'will undergo'], 1, 'Thức giả định (**mandative subjunctive**): sau *require / insist / recommend / essential + that + S*, động từ ở dạng **nguyên mẫu không chia** (*undergo*).'],
            ['Port congestion made ___ impossible to return the empty containers within the free time.', ['this', 'that', 'it', 'there'], 2, 'Cấu trúc **make / find / consider + it (tân ngữ giả) + adj + to-V**.' ]
          ],
          business: [
            ['The auditor insisted that the travel expense policy ___ updated immediately.', ['be', 'is', 'was', 'has been'], 0, 'Thức giả định bị động sau *insisted that + S*: dùng **be + V3** (*be updated*) cho mọi ngôi và mọi thì.']
          ],
          general: [
            ['The doctor recommended that my grandfather ___ salt intake for three months.', ['reduces', 'reduce', 'reduced', 'is reducing'], 1, 'Sau *recommended that + S*, thức giả định dùng động từ nguyên mẫu **reduce**.' ]
          ]
        }[theme];
        var r = pick(items);
        return { t: 'mc', unit: 'c1c2-23', generated: true, q: r[0], opts: r[1], a: r[2], why: r[3] };
      }
    },
    {
      domain: 'reporting', unit: 'c1c2-25', level: 'c1c2', concept: 'Động từ tường thuật + giới từ & Whether vs If',
      make: function (theme, pick) {
        var items = {
          logistics: [
            { q: 'Sửa lỗi: The procurement committee is still debating [if to lock] in ocean freight rates for twelve months.', a: ['whether to lock'], why: 'Trước **to-infinitive** (*to lock*), chỉ được dùng **whether**, tuyệt đối không dùng *if*.' },
            { q: '“It was not our driver who damaged the warehouse barrier,” the transport manager said.', key: 'DENIED', lead: 'The transport manager ___ the warehouse barrier.', a: ['denied damaging', 'denied having damaged', 'denied that their driver had damaged'], why: 'Động từ **deny + V-ing / having V3** (hoặc *that + mệnh đề lùi thì*), không đi với *to-V*.' }
          ],
          business: [
            { q: 'Sửa lỗi: Several shareholders objected [to extend] the chief executive’s bonus package.', a: ['to extending'], why: 'Trong *object to*, chữ *to* là **giới từ** nên theo sau bắt buộc là **V-ing** (*to extending*).' }
          ],
          general: [
            { q: 'Sửa lỗi: Mai could not decide [if to accept] the postgraduate offer in Melbourne.', a: ['whether to accept'], why: 'Trước động từ nguyên mẫu có *to*, bắt buộc dùng **whether to V**, không dùng *if to V*.' }
          ]
        }[theme];
        var x = pick(items);
        return x.key
          ? { t: 'rewrite', unit: 'c1c2-25', generated: true, q: x.q, key: x.key, lead: x.lead, a: x.a, why: x.why }
          : { t: 'gap', unit: 'c1c2-25', generated: true, q: x.q, a: x.a, why: x.why };
      }
    },
    {
      domain: 'clauses', unit: 'c1c2-17', level: 'c1c2', concept: 'Mệnh đề phân từ, Whereby & Nhượng bộ nâng cao',
      make: function (theme, pick) {
        var items = {
          logistics: [
            ['___ against the commercial invoice, the draft bill of lading was sent back to the carrier for amendment.', ['Having checked', 'Checking', 'Having been checked', 'To check'], 2, 'Chủ ngữ mệnh đề chính là *the draft bill of lading* (vật chịu tác động được kiểm tra trước đó) -> dùng phân từ hoàn thành bị động **Having been checked**.'],
            ['We signed a VMI agreement ___ the supplier holds three weeks of buffer stock near our Binh Duong plant.', ['whereby', 'which', 'what', 'whom'], 0, '**Whereby** (= *by which* / theo đó) nối sau các danh từ *agreement, system, arrangement, policy* trong văn phong C1–C2.']
          ],
          business: [
            ['Impressive ___ the startup’s revenue growth looked on paper, its cash flow remained negative.', ['although', 'despite', 'though', 'even'], 2, 'Đảo tính từ lên đầu câu nhượng bộ dùng công thức **Adj + as / though + S + V** (cấm dùng *although*).']
          ],
          general: [
            ['___ in heavy rain for forty minutes, the hikers were relieved to spot a mountain shelter.', ['Walked', 'Having walked', 'Having been walked', 'Being walk'], 1, 'Chủ ngữ *the hikers* chủ động đi bộ trước đó -> dùng phân từ hoàn thành chủ động **Having walked**.' ]
          ]
        }[theme];
        var r = pick(items);
        return { t: 'mc', unit: 'c1c2-17', generated: true, q: r[0], opts: r[1], a: r[2], why: r[3] };
      }
    },
    {
      domain: 'inversion', unit: 'c1c2-19', level: 'c1c2', concept: 'Đảo ngữ nhấn mạnh & Câu chẻ (Cleft sentences)',
      make: function (theme, pick) {
        var items = {
          logistics: [
            { q: 'We only realised the HS code was outdated after customs selected the shipment for inspection.', key: 'UNTIL', lead: 'Not until customs selected the shipment for inspection ___ the HS code was outdated.', a: ['did we realise', 'did we realize'], why: 'Khi **Not until + mệnh đề thời gian** đứng đầu câu, ta đảo trợ động từ ở **mệnh đề chính phía sau**: *did we realise*.' },
            { q: 'As soon as the container arrived at the depot, the quality team took moisture readings.', key: 'SOONER', lead: 'No sooner ___ at the depot than the quality team took moisture readings.', a: ['had the container arrived'], why: 'Cấu trúc **No sooner + had + S + V3 + than + S + V2**.' }
          ],
          business: [
            { q: 'The negotiators had no idea that raw material prices would plummet the following month.', key: 'LITTLE', lead: 'Little ___ that raw material prices would plummet the following month.', a: ['did the negotiators know', 'did the negotiators realise', 'did the negotiators realize'], why: '**Little** mang nghĩa phủ định đứng đầu câu -> đảo trợ động từ **did + S + V nguyên mẫu**.' }
          ],
          general: [
            { q: 'You must not leave the emergency exit blocked under any circumstances.', key: 'CIRCUMSTANCES', lead: 'Under no circumstances ___ blocked.', a: ['must you leave the emergency exit', 'should you leave the emergency exit', 'is the emergency exit to be left'], why: 'Cụm giới từ phủ định **Under no circumstances** đứng đầu câu kéo theo đảo ngữ **Aux/Modal + S + V**.' }
          ]
        }[theme];
        var x = pick(items);
        return { t: 'rewrite', unit: 'c1c2-19', generated: true, q: x.q, key: x.key, lead: x.lead, a: x.a, why: x.why };
      }
    },
    {
      domain: 'nouns', unit: 'b2-07', level: 'b2', concept: 'Danh từ không đếm được & Lượng từ',
      make: function (theme, pick) {
        var items = {
          logistics: [
            { q: 'Sửa lỗi: The customs broker gave us [an urgent advice] regarding the new certificate of origin rules.', a: ['some urgent advice', 'urgent advice', 'a piece of urgent advice'], why: '**Advice** là danh từ **không đếm được**, không đi trực tiếp với *a/an* (dùng *some advice* hoặc *a piece of advice*).' }
          ],
          business: [
            { q: 'Sửa lỗi: Very [little applicants] met the bilingual requirement for the regional buyer role.', a: ['few applicants'], why: '*Applicants* là danh từ đếm được số nhiều nên phải đi với **few** (không dùng *little*).' }
          ],
          general: [
            { q: 'Sửa lỗi: Please check that all your [luggages] have a name tag before boarding the coach.', a: ['luggage', 'bags', 'suitcases'], why: '**Luggage** là danh từ không đếm được, không bao giờ có dạng số nhiều *luggages*.' }
          ]
        }[theme];
        var x = pick(items);
        return { t: 'gap', unit: 'b2-07', generated: true, q: x.q, a: x.a, why: x.why };
      }
    },
    {
      domain: 'modifiers', unit: 'c1c2-15', level: 'c1c2', concept: 'So sánh kép, So/Such & Tính từ không phân bậc',
      make: function (theme, pick) {
        var items = {
          logistics: [
            ['___ our order volume grows, the stronger our bargaining power becomes with tier-one mills.', ['More', 'The more', 'The most', 'As much'], 1, 'Cấu trúc so sánh đồng tiến (so sánh kép): **The + comparative..., the + comparative...** (*The more..., the stronger...*).']
          ],
          business: [
            ['The financial audit had to be spotless; even a minor discrepancy would have been ___ unacceptable.', ['very', 'fairly', 'utterly', 'slightly'], 2, '*Unacceptable* là tính từ không phân bậc (**ungradable**) nên đi với trạng từ nhấn mạnh tuyệt đối **utterly / completely / totally**, không dùng *very / slightly*.' ]
          ],
          general: [
            ['It was ___ dense fog that all domestic flights out of Noi Bai had to be rescheduled.', ['so', 'such', 'such a', 'too'], 1, '*Fog* trong ngữ cảnh này là danh từ không đếm được -> dùng **such + adj + N không đếm được + that** (không có *a*).' ]
          ]
        }[theme];
        var r = pick(items);
        return { t: 'mc', unit: 'c1c2-15', generated: true, q: r[0], opts: r[1], a: r[2], why: r[3] };
      }
    },
    {
      domain: 'questions', unit: 'b2-19', level: 'b2', concept: 'Câu hỏi gián tiếp & Câu hỏi đuôi đặc biệt',
      make: function (theme, pick) {
        var items = {
          logistics: [
            ['Could you let us know when ___ ready for pick-up at your Dong Nai warehouse?', ['will the pallets be', 'the pallets will be', 'are the pallets', 'do the pallets be'], 1, 'Câu hỏi gián tiếp sau *Could you let us know when...* phải giữ **trật tự câu kể S + V** (*the pallets will be*).'],
            ['Hardly any containers were damaged during the typhoon, ___?', ['weren’t they', 'were they', 'did they', 'didn’t they'], 1, '*Hardly any* mang nghĩa **phủ định** nên phần câu hỏi đuôi phải ở dạng **khẳng định** (*were they?*).' ]
          ],
          business: [
            ['Let’s review the supplier scorecard before inviting bids for next quarter, ___?', ['will we', 'don’t we', 'shall we', 'aren’t we'], 2, 'Câu rủ rê bắt đầu bằng **Let’s...** luôn dùng câu hỏi đuôi **shall we?**.' ]
          ],
          general: [
            ['Do you happen to know whether ___ a direct shuttle bus from the airport to Hoi An?', ['is there', 'there is', 'does there', 'there be'], 1, 'Câu hỏi gián tiếp sau *Do you happen to know whether...* giữ trật tự xuôi **there is**.' ]
          ]
        }[theme];
        var r = pick(items);
        return { t: 'mc', unit: 'b2-19', generated: true, q: r[0], opts: r[1], a: r[2], why: r[3] };
      }
    }
  ];

  // 6. Xưởng Lắp Câu Tương Tác (Interactive Sentence Builder – B2 to C2 Syntactic Assembly)
  var SENTENCE_BUILDER = [
    {
      id: 'sb-01', unit: 'b2-27', level: 'B2+', domain: 'inversion',
      goal: 'Lắp câu Đảo ngữ với "No sooner... than" để diễn tả hai sự kiện nối tiếp nhau tức thì tại cảng.',
      vi: 'Vừa mới cập cầu cảng Cát Lái thì con tàu đã được đội hải quan kiểm tra chứng từ.',
      slots: ['Cụm phủ định đầu câu', 'Trợ động từ đảo', 'Chủ ngữ', 'Quá khứ phân từ (V3)', 'Cụm nơi chốn', 'Liên từ cặp', 'Mệnh đề quá khứ đơn'],
      chunks: ['No sooner', 'had', 'the vessel', 'berthed', 'at Cat Lai port', 'than', 'customs officers inspected the manifest.'],
      distractors: ['when', 'the vessel had'],
      why: 'Công thức chuẩn: **No sooner + had + Chủ ngữ + V3 + than + Chủ ngữ + V2**. Bẫy cần tránh: không dùng *when* với *No sooner* và không để *the vessel had* (chưa đảo ngữ).'
    },
    {
      id: 'sb-02', unit: 'c1c2-11', level: 'C1', domain: 'conditionals',
      goal: 'Lắp câu Đảo ngữ điều kiện loại 3 phủ định (không dùng If) trong bối cảnh quản trị rủi ro thu mua.',
      vi: 'Nếu đội thu mua không phê duyệt sẵn nhà cung cấp thứ hai thì dây chuyền đã phải ngừng hoạt động.',
      slots: ['Trợ động từ Had đảo', 'Chủ ngữ', 'Từ phủ định tách rời', 'V3 + Tân ngữ', 'Kết quả loại 3 (would have V3)'],
      chunks: ['Had', 'our sourcing team', 'not', 'qualified a backup vendor,', 'the assembly line would have halted.'],
      distractors: ["Hadn't", 'would halt.'],
      why: 'Trong đảo ngữ điều kiện **Had + S + not + V3**, chữ *not* phải đứng **sau chủ ngữ** (tuyệt đối không dùng *Hadn’t* ở đầu câu). Vế kết quả quá khứ dùng *would have + V3*.'
    },
    {
      id: 'sb-03', unit: 'c1c2-19', level: 'C1–C2', domain: 'inversion',
      goal: 'Lắp câu Đảo ngữ với "Not until" (lưu ý vị trí đảo ngữ nằm ở mệnh đề chính!).',
      vi: 'Mãi cho đến khi đối chiếu phiếu nhập kho với hóa đơn, chúng tôi mới phát hiện thiếu hai thùng hàng.',
      slots: ['Not until + Mệnh đề thời gian (KHÔNG đảo)', 'Trợ động từ đảo ở mệnh đề chính', 'Chủ ngữ chính', 'Động từ nguyên mẫu + Tân ngữ'],
      chunks: ['Not until we matched the GRN against the invoice', 'did', 'we', 'spot the two-carton shortage.'],
      distractors: ['we spotted', 'did we matched'],
      why: 'Với **Not until + mệnh đề phụ**, mệnh đề phụ đi ngay sau *Not until* giữ trật tự bình thường, còn **mệnh đề chính phía sau mới đảo trợ động từ** (*did + we + V nguyên mẫu*).'
    },
    {
      id: 'sb-04', unit: 'c1c2-07', level: 'C1', domain: 'passive',
      goal: 'Lắp câu Bị động tường thuật khách quan với nguyên mẫu hoàn thành (Impersonal Passive Reporting).',
      vi: 'Các hãng tàu lớn được cho là đã khóa hợp đồng nhiên liệu dài hạn từ đầu năm ngoái.',
      slots: ['Chủ ngữ được tường thuật', 'To be + V3 tường thuật (hiện tại)', 'Nguyên mẫu hoàn thành (to have V3)', 'Tân ngữ', 'Trạng ngữ thời gian quá khứ'],
      chunks: ['Major shipping lines', 'are believed', 'to have locked in', 'long-term fuel contracts', 'early last year.'],
      distractors: ['to lock in', 'that they locked in'],
      why: 'Khi động từ tường thuật ở hiện tại (*are believed*) nhưng hành động bên trong xảy ra ở quá khứ (*early last year*), ta dùng **to have + V3** (*to have locked in*).'
    },
    {
      id: 'sb-05', unit: 'c1c2-23', level: 'C1', domain: 'complements',
      goal: 'Lắp câu dùng Thức giả định (Mandative Subjunctive) trong điều khoản hợp đồng thương mại.',
      vi: 'Phòng pháp chế yêu cầu điều khoản phạt giao hàng trễ phải được nêu rõ trong phụ lục.',
      slots: ['Chủ ngữ + Động từ yêu cầu', 'Liên từ that', 'Chủ ngữ mệnh đề phụ (số ít)', 'Thức giả định bị động (be + V3)', 'Cụm giới từ'],
      chunks: ['Our legal department insisted', 'that', 'the late-delivery penalty clause', 'be stated clearly', 'in the contract appendix.'],
      distractors: ['is stated clearly', 'was stated clearly'],
      why: 'Sau *insist / demand / recommend / essential + that + S*, **thức giả định** dùng động từ nguyên mẫu **be + V3** (*be stated*) không chia theo thì hay ngôi số ít.'
    },
    {
      id: 'sb-06', unit: 'c1c2-17', level: 'C1', domain: 'clauses',
      goal: 'Lắp câu Mệnh đề phân từ hoàn thành bị động (Having been + V3) rút gọn cùng chủ ngữ.',
      vi: 'Sau khi đã được khai báo hải quan trước, lô hàng linh kiện được thông quan chỉ trong hai giờ.',
      slots: ['Phân từ hoàn thành bị động', 'Bổ ngữ cụm phân từ', 'Chủ ngữ chính (vật chịu tác động)', 'Động từ mệnh đề chính', 'Trạng ngữ thời gian'],
      chunks: ['Having been pre-cleared', 'through the electronic portal,', 'the component shipment', 'passed customs', 'within two hours.'],
      distractors: ['Having pre-cleared', 'Pre-clearing'],
      why: 'Chủ ngữ chính là *the component shipment* (lô hàng **được** khai báo trước đó), nên mệnh đề phân từ rút gọn ở đầu câu phải ở thể bị động hoàn thành **Having been + V3**.'
    },
    {
      id: 'sb-07', unit: 'c1c2-13', level: 'C1', domain: 'conditionals',
      goal: 'Lắp câu Giả định phê bình khéo với "It’s high time" trong họp vận hành kho.',
      vi: 'Đã đến lúc chúng ta phải thay quy trình kiểm đếm thủ công bằng máy quét mã vạch.',
      slots: ['Cấu trúc mở đầu', 'Chủ ngữ', 'Động từ lùi về Quá khứ đơn', 'Tân ngữ', 'Giới từ + Phương tiện thay thế'],
      chunks: ['It is high time', 'our warehouse team', 'replaced', 'manual stock counting', 'with barcode scanners.'],
      distractors: ['replaces', 'should replace'],
      why: 'Sau **It is (high / about) time + Chủ ngữ**, động từ bắt buộc chia ở **quá khứ đơn** (*replaced*) dù đang đề xuất hành động cho hiện tại.'
    },
    {
      id: 'sb-08', unit: 'b2-19', level: 'B2', domain: 'questions',
      goal: 'Lắp câu Hỏi gián tiếp kết hợp Quá khứ tiếp diễn lịch sự để đàm phán điều khoản thanh toán.',
      vi: 'Tôi muốn hỏi khéo liệu bên bạn có thể hỗ trợ điều khoản thanh toán Net 45 cho đơn hàng này không.',
      slots: ['Mệnh đề mở lời lịch sự (QK tiếp diễn)', 'Liên từ nghi vấn', 'Chủ ngữ phụ', 'Modal lùi thì + V nguyên mẫu', 'Tân ngữ'],
      chunks: ['I was wondering', 'whether', 'your finance team', 'could support', 'Net 45 payment terms for this order.'],
      distractors: ['could your finance team support', 'if to support'],
      why: '**I was wondering whether/if + S + could + V**: vừa dùng quá khứ tiếp diễn để tăng độ lịch thiệp, vừa giữ đúng trật tự xuôi **Chủ ngữ + Động từ** của câu hỏi gián tiếp.'
    },
    {
      id: 'sb-09', unit: 'c1c2-17', level: 'C1–C2', domain: 'clauses',
      goal: 'Lắp câu Đảo tính từ nhượng bộ (Adj + though/as + S + V) thay cho Although.',
      vi: 'Mặc dù giá xuất xưởng tại Thái Lan trông rất hấp dẫn, tổng chi phí về kho vẫn vượt ngân sách.',
      slots: ['Tính từ đảo lên đầu', 'Liên từ as / though', 'Chủ ngữ + Động từ liên kết', 'Mệnh đề chính chỉ kết quả ngược lại'],
      chunks: ['Attractive', 'though', 'the factory price in Thailand looked,', 'the total landed cost still exceeded our budget.'],
      distractors: ['although', 'despite'],
      why: 'Khi đảo tính từ/trạng từ lên đầu mệnh đề nhượng bộ (**Adj + though / as + S + V**), ta chỉ được dùng *though* hoặc *as*, tuyệt đối **không dùng although**.'
    },
    {
      id: 'sb-10', unit: 'c1c2-19', level: 'C1', domain: 'inversion',
      goal: 'Lắp câu Chẻ nhấn mạnh với mệnh đề danh ngữ What (Wh-cleft sentence) trong thuyết trình chiến lược.',
      vi: 'Điều mà chuỗi cung ứng của chúng ta đang cần nhất lúc này là đa dạng hóa nguồn nguyên liệu.',
      slots: ['Mệnh đề danh ngữ What làm chủ ngữ', 'Động từ liên kết số ít', 'To-infinitive (có hoặc không to) + Tân ngữ'],
      chunks: ['What our supply chain needs most right now', 'is', 'to diversify our raw material sources.'],
      distractors: ['are', 'diversifying of'],
      why: 'Câu chẻ **What + S + V + is/was + (to) V**: nhấn mạnh hành động giải pháp trọng tâm, rất đắc lực khi viết báo cáo hoặc trình bày đề xuất.'
    },
    {
      id: 'sb-11', unit: 'b2-15', level: 'B2', domain: 'passive',
      goal: 'Lắp câu Thể sai khiến bị động (Causative have + O + V3) trong nghiệp vụ kiểm định hàng hóa.',
      vi: 'Chúng tôi đã thuê đơn vị giám định độc lập kiểm tra độ ẩm toàn bộ lô cà phê trước khi đóng cont.',
      slots: ['Chủ ngữ + Động từ have chia thì', 'Tân ngữ chỉ vật', 'Quá khứ phân từ (V3)', ' Tác nhân (by...)', 'Mệnh đề thời gian'],
      chunks: ['We had', 'the entire coffee consignment', 'tested for moisture', 'by an independent surveyor', 'before container stuffing.'],
      distractors: ['to test for moisture', 'testing for moisture'],
      why: 'Cấu trúc nhờ/thuê bên thứ ba thực hiện lên vật: **have / get + Vật + V3** (*had the entire coffee consignment tested*).'
    },
    {
      id: 'sb-12', unit: 'c1c2-21', level: 'C1–C2', domain: 'nouns',
      goal: 'Lắp câu Danh từ hóa (Nominalisation) giúp chuyển văn nói rời rạc thành văn viết báo cáo súc tích.',
      vi: 'Việc cảng mở rộng bến nước sâu gần đây đã giúp rút ngắn đáng kể thời gian chờ cập cầu của tàu.',
      slots: ['Cụm danh từ hóa làm chủ ngữ', 'Động từ hoàn thành + Trạng từ mức độ', 'Tân ngữ cụm danh từ ghép'],
      chunks: ['The recent expansion of deep-water berths', 'has significantly reduced', 'vessel waiting times at the port.'],
      distractors: ['Because the port expanded recently', 'three-days waiting'],
      why: 'Danh từ hóa (**The recent expansion of...** thay cho *Because the port recently expanded...*) giúp câu văn báo cáo C1–C2 trang trọng, khách quan và giàu thông tin.'
    }
  ];

  // 7. Ứng dụng Ngữ pháp vào Thực tế (Real-Life Grammar Studio)
  var REAL_LIFE = {
    // 7A. Nâng cấp câu từ B1 thô -> B2 lịch sự -> C1/C2 chuyên nghiệp (Register & Structure Upgrader)
    upgrades: [
      {
        id: 'up-01', context: 'Email hỏi tiến độ vận đơn (Logistics / XNK)',
        raw: 'When will you send the draft B/L? Send it today so we do not pay demurrage.',
        issue: 'Câu hỏi trực tiếp + mệnh lệnh trần dễ gây cảm giác thúc ép, thiếu chuyên nghiệp khi làm việc với đối tác quốc tế.',
        targetUnits: ['b2-19', 'c1c2-17'],
        q: 'Chọn bản nâng cấp dùng **Câu hỏi gián tiếp lịch sự (b2-19)** kết hợp **Mệnh đề mục đích tiêu cực so as to avoid (c1c2-17)** chuẩn C1:',
        opts: [
          'Could you let us know when will you send the draft B/L for not paying demurrage charges?',
          'Could you please let us know when the draft B/L will be ready, so as to avoid incurring demurrage charges?',
          'Please tell me when is the draft B/L ready so that we will not paying demurrage.'
        ],
        a: 1,
        why: 'Đáp án B giữ đúng trật tự xuôi **when the draft B/L will be ready** (b2-19) và dùng cụm mục đích trang trọng **so as to avoid incurring...** (c1c2-17) thay vì câu mệnh lệnh gắt.'
      },
      {
        id: 'up-02', context: 'Đàm phán điều khoản hợp đồng & giá với nhà cung cấp (Procurement)',
        raw: 'If you lower the unit price by 5%, we can sign a 12-month contract. If you need details, call me.',
        issue: 'Lặp hai mệnh đề "If" liên tiếp làm email đơn điệu; vế kết thư có thể nâng lên đảo ngữ thương mại chuẩn C1.',
        targetUnits: ['c1c2-11', 'b2-09'],
        q: 'Chọn bản nâng cấp C1 sử dụng **Liên từ điều kiện Provided that** và **Đảo ngữ điều kiện Should you...**:',
        opts: [
          'Provided that you can lower the unit price by 5%, we are prepared to commit to a 12-month agreement. Should you require any further details, please feel free to reach out.',
          'Provided that you will lower the unit price by 5%, we commit to 12 months. Should you required details, call me.',
          'Unless you lower the unit price by 5%, we can sign a 12-month contract. Had you needed details, please contact us.'
        ],
        a: 0,
        why: '**Provided that + Hiện tại đơn** nêu điều kiện thương lượng sắc bén (không dùng *will*); **Should you require...** là cấu trúc đảo ngữ điều kiện loại 1 chuẩn mực trong email quốc tế.'
      },
      {
        id: 'up-03', context: 'Từ chối yêu cầu tăng giá đồng loạt của nhà cung cấp (Cost & Negotiation)',
        raw: 'We understand your electricity cost increased, but we cannot accept a 10% price hike.',
        issue: 'Cấu trúc "...but..." ở mức B1; nâng lên nhượng bộ C1 + nhấn mạnh "emphatic do" sẽ vừa đồng cảm vừa giữ vững lập trường.',
        targetUnits: ['c1c2-01', 'c1c2-17'],
        q: 'Chọn câu phản biện C1 kết hợp **Nhượng bộ Much as / While** và **Trợ động từ nhấn mạnh do (c1c2-01)**:',
        opts: [
          'Although we do understands your rising utility costs, but a 10% blanket hike is out of the question.',
          'Despite we understand your rising utility costs, we cannot absorb a 10% hike.',
          'While we do appreciate the pressure from rising utility costs, our margins simply cannot absorb a 10% blanket increase.'
        ],
        a: 2,
        why: '**While we do appreciate...** dùng *emphatic do + V nguyên mẫu* (c1c2-01) để thể hiện sự thiện chí chân thành trước khi đưa ra giới hạn cứng rắn, không mắc lỗi *Although...but* hay *Despite + S+V*.'
      },
      {
        id: 'up-04', context: 'Đưa điều khoản bắt buộc vào biên bản nghiệm thu / hợp đồng (Legal & Quality)',
        raw: 'It is very important that the supplier replaces all defective items within seven days.',
        issue: 'Dùng "very important" + hiện tại đơn bình thường chưa thể hiện được tính ràng buộc pháp lý của văn bản hợp đồng C1–C2.',
        targetUnits: ['c1c2-15', 'c1c2-23'],
        q: 'Chọn bản nâng cấp dùng **Tính từ tuyệt đối imperative/essential** và **Thức giả định Mandative Subjunctive (c1c2-23)**:',
        opts: [
          'It is absolutely imperative that the supplier replace all defective items within seven working days.',
          'It is very imperative that the supplier replaces all defective items within seven working days.',
          'It is essential that the supplier to replace all defective items within seven working days.'
        ],
        a: 0,
        why: '*Imperative* là tính từ không phân bậc nên đi với **absolutely** (c1c2-15), và kéo theo **thức giả định** `that + the supplier + replace` (động từ nguyên mẫu không chia `-s`, c1c2-23).'
      },
      {
        id: 'up-05', context: 'Báo cáo quản trị rủi ro chuỗi cung ứng gửi Ban Giám đốc (Executive Report)',
        raw: 'People expect port congestion will get worse next month. Because we rely on one vendor, that is risky.',
        issue: 'Chủ ngữ "People expect..." thiếu tính khách quan học thuật/báo cáo; câu thứ hai rời rạc, thiếu danh từ hóa.',
        targetUnits: ['c1c2-07', 'c1c2-21'],
        q: 'Chọn bản viết lại chuẩn báo cáo C1–C2 dùng **Bị động tường thuật (c1c2-07)** và **Danh từ hóa Nominalisation (c1c2-21)**:',
        opts: [
          'Port congestion is expected that it worsens next month, and relying on one vendor is risk.',
          'Port congestion is projected to intensify next month, exposing our heavy reliance on a single source to severe disruption risk.',
          'It is projected port congestion to intensify next month, and our reliance on one vendor is very impossible.'
        ],
        a: 1,
        why: 'Kết hợp **is projected to intensify** (bị động tường thuật khách quan), mệnh đề phân từ chỉ kết quả **exposing...**, và danh từ hóa **our heavy reliance on a single source** (c1c2-21).'
      },
      {
        id: 'up-06', context: 'Thương lượng kéo giãn điều khoản thanh toán khéo léo (Finance & Buyer)',
        raw: 'Can you change payment terms from 100% upfront to Net 45?',
        issue: 'Hỏi thẳng "Can you..." về tiền bạc rất dễ bị nhà cung cấp từ chối ngay lập tức.',
        targetUnits: ['c1c2-03', 'b2-19'],
        q: 'Chọn cách mở lời đàm phán tinh tế dùng **Quá khứ tiếp diễn lịch sự (c1c2-03)** + **Câu hỏi gián tiếp (b2-19)**:',
        opts: [
          'We were wondering whether there might be some flexibility to transition from advance payment to Net 45 terms.',
          'We were wondering whether might there be flexibility to change from advance payment to Net 45.',
          'Could you tell me can we transition from 100% upfront payment to Net 45 terms?'
        ],
        a: 0,
        why: '**We were wondering whether + S + might + V**: lùi cả *wonder* về quá khứ tiếp diễn và *may* về *might*, đồng thời giữ đúng trật tự xuôi `there might be`.'
      }
    ],

    // 7B. Phòng khám Biên tập Email & Báo cáo Thực tế (Contextual Multi-Error Document Clinic)
    clinics: [
      {
        id: 'cl-01',
        title: 'Email đàm phán xử lý lô hàng trễ & yêu cầu giữ giá (Procurement Email)',
        role: 'Bạn là Purchasing Executive rà soát bản nháp email trước khi gửi nhà cung cấp nước ngoài.',
        intro: 'Bản nháp dưới đây có **4 lỗi ngữ pháp B2–C1 điển hình**. Hãy sửa từng phần được đánh dấu `[1]` đến `[4]` để email chuẩn xác 100%:',
        body: 'Dear Mr. Tanaka,\n\nThank you for your update regarding Purchase Order #VN-408. `[1: Despite of]` the severe port congestion in Busan last week, our assembly plant is now running critically low on grade-B resin. `[2: Hadn\'t we kept]` a small buffer stock in Binh Duong, our production line would have halted yesterday.\n\nCould you please confirm `[3: when will the replacement vessel berth]` at Cat Lai port? In addition, regarding your Q4 quotation, our management insists that the unit price `[4: remains]` locked at 4.40 USD until December, as soon as we confirm the annual volume commitment.\n\nWe look forward to hearing from you.\nBest regards,\nProcurement Team',
        items: [
          { tag: '1', wrong: 'Despite of', unit: 'b2-25', a: ['Despite', 'In spite of'], hint: 'Giới từ nhượng bộ đứng trước cụm danh từ "the severe port congestion"', why: '**Despite** đi trực tiếp với cụm danh từ (không có *of*); nếu muốn có *of* phải viết **In spite of**.' },
          { tag: '2', wrong: "Hadn't we kept", unit: 'c1c2-11', a: ['Had we not kept'], hint: 'Đảo ngữ câu điều kiện loại 3 phủ định', why: 'Trong đảo ngữ câu điều kiện, **not** đứng sau chủ ngữ (**Had we not kept**), tuyệt đối không viết tắt *Hadn’t* ở đầu câu.' },
          { tag: '3', wrong: 'when will the replacement vessel berth', unit: 'b2-19', a: ['when the replacement vessel will berth'], hint: 'Trật tự từ trong câu hỏi gián tiếp sau "Could you please confirm..."', why: 'Câu hỏi gián tiếp phải giữ **trật tự câu kể S + V**: *when the replacement vessel will berth*.' },
          { tag: '4', wrong: 'remains', unit: 'c1c2-23', a: ['remain', 'should remain'], hint: 'Thức giả định (Mandative Subjunctive) sau "insists that the unit price..."', why: 'Sau *insists that + S* (mang nghĩa yêu cầu thực hiện), thức giả định dùng động từ nguyên mẫu **remain** (hoặc *should remain*).' }
        ]
      },
      {
        id: 'cl-02',
        title: 'Báo cáo phân tích chi phí TCO & tồn kho gửi Giám đốc Chuỗi cung ứng',
        role: 'Bạn đang biên tập tóm tắt báo cáo (Executive Summary) trình sếp duyệt phương án mua thiết bị & lưu kho.',
        intro: 'Sửa **4 lỗi ngữ pháp B2–C2** về danh từ không đếm được, mệnh đề phân từ, thời giả định và đảo ngữ:',
        body: 'Executive Summary – Q4 Warehouse & Cost Review\n\n1. `[1: Checking against]` three competing quotations, the electric forklift from Vendor B offers the lowest five-year Total Cost of Ownership, even though its upfront price is 6% higher.\n2. The consultant provided `[2: many valuable informations]` on warehouse automation, showing that our current annual carrying cost wipes out bulk-purchase discounts.\n3. `[3: No sooner we had]` switched to consolidated FTL trucking `[4: when]` monthly domestic freight expenses dropped by 11% — proving it is high time we renegotiated all regional lanes.',
        items: [
          { tag: '1', wrong: 'Checking against', unit: 'c1c2-17', a: ['Checked against', 'When checked against', 'Having been checked against'], hint: 'Chủ ngữ chính phía sau là "the electric forklift" (vật được đối chiếu)', why: 'Chủ ngữ chính là *the electric forklift* (bị/được đối chiếu với 3 báo giá), nên mệnh đề phân từ đầu câu phải ở dạng bị động **Checked against** / **Having been checked against**.' },
          { tag: '2', wrong: 'many valuable informations', unit: 'b2-07', a: ['much valuable information', 'a great deal of valuable information', 'a lot of valuable information', 'valuable information'], hint: 'Danh từ không đếm được "information" + lượng từ phù hợp', why: '**Information** là danh từ không đếm được: không thêm *-s* và không đi với *many*.' },
          { tag: '3', wrong: 'No sooner we had', unit: 'b2-27', a: ['No sooner had we'], hint: 'Đảo trợ động từ sau "No sooner" đứng đầu câu', why: '**No sooner** đứng đầu câu bắt buộc đảo trợ động từ *had* lên trước chủ ngữ: **No sooner had we**.' },
          { tag: '4', wrong: 'when', unit: 'b2-27', a: ['than'], hint: 'Liên từ đi theo cặp cố định với "No sooner..."', why: '**No sooner...** luôn đi với **than** (còn *Hardly / Scarcely* mới đi với *when*).' }
        ]
      },
      {
        id: 'cl-03',
        title: 'Biên bản xử lý sự cố thông quan & L/C xuất nhập khẩu',
        role: 'Bạn kiểm tra email giải trình gửi ngân hàng và bộ phận xuất nhập khẩu.',
        intro: 'Sửa **4 lỗi ngữ pháp** về mệnh đề thời gian, bị động tường thuật, whether/if và suy đoán quá khứ:',
        body: 'Internal Memo – Shipment #SG-819 Customs & L/C Status\n\n• Our broker will resubmit the amended commercial invoice as soon as the carrier `[1: will issue]` the corrected gross weight certificate.\n• Two wooden crates arrived slightly wet; the tarpaulin `[2: must torn]` during heavy winds at the transshipment port.\n• The shipping line `[3: is rumoured that it experienced]` a system outage yesterday, leaving exporters unsure `[4: if to rebook]` urgent cargo onto air freight.',
        items: [
          { tag: '1', wrong: 'will issue', unit: 'b2-05', a: ['issues', 'has issued'], hint: 'Thì của động từ sau liên từ thời gian "as soon as"', why: 'Mệnh đề thời gian sau **as soon as** chỉ tương lai phải dùng **hiện tại đơn** (*issues*) hoặc **hiện tại hoàn thành** (*has issued*), không dùng *will*.' },
          { tag: '2', wrong: 'must torn', unit: 'b2-13', a: ['must have torn', 'must have been torn'], hint: 'Suy đoán chắc chắn về sự việc đã xảy ra trong quá khứ', why: 'Suy đoán quá khứ dùng **must + have + V3** (*must have torn* hoặc bị động *must have been torn*).' },
          { tag: '3', wrong: 'is rumoured that it experienced', unit: 'c1c2-07', a: ['is rumoured to have experienced', 'is rumored to have experienced'], hint: 'Cấu trúc bị động tường thuật với chủ ngữ riêng "The shipping line"', why: 'Khi đưa chủ ngữ lên đầu câu bị động tường thuật, phải dùng **S + is rumoured + to have + V3** (không viết *S + is rumoured that...*).' },
          { tag: '4', wrong: 'if to rebook', unit: 'c1c2-25', a: ['whether to rebook'], hint: 'Từ nối nghi vấn đứng ngay trước động từ nguyên mẫu "to rebook"', why: 'Trước **to-infinitive**, chỉ được phép dùng **whether to V**, không dùng *if to V*.' }
        ]
      }
    ]
  };

  // 8. Ngân hàng Thẻ Ngữ Pháp Lặp Lại Ngắt Quãng Gốc (Active-Recall Grammar SRS Seed – 27 Core Cards, 1 per Grammar Unit)
  var GRAMMAR_CARDS_SEED = [
    { id: 'gc-b2-01', unit: 'b2-01', front: 'Each pallet ___ (weigh) 600 kg now, and the clerk ___ (weigh) the last crate.', key: 'STATIVE vs DYNAMIC', ans: 'weighs / is weighing', rule: 'Stative verb chỉ đặc tính cố định dùng thì đơn (weighs); thao tác hành động tạm thời dùng tiếp diễn (is weighing).' },
    { id: 'gc-b2-03', unit: 'b2-03', front: 'At first Minh wasn’t used to ___ (handle) night dispatches, though he used to ___ (work) late at college.', key: 'USED TO', ans: 'handling / work', rule: 'be/get used to + V-ing (quen với); used to + V nguyên mẫu (thói quen quá khứ đã dừng).' },
    { id: 'gc-b2-05', unit: 'b2-05', front: 'We will release payment once the shipment ___ (clear) customs.', key: 'TIME CLAUSE', ans: 'clears (or has cleared)', rule: 'Mệnh đề thời gian tương lai (when, once, as soon as, until, by the time) dùng thì HIỆN TẠI, cấm dùng will.' },
    { id: 'gc-b2-07', unit: 'b2-07', front: 'Sửa lỗi: We received many useful [informations] and had [little] delays.', key: 'COUNTABILITY', ans: 'much/some useful information · few delays', rule: 'Information/advice/equipment không đếm được; delays đếm được số nhiều nên đi với few / a few.' },
    { id: 'gc-b2-09', unit: 'b2-09', front: 'Take spare labels ___ (phòng khi) the outer cartons get wet in transit.', key: 'IN CASE vs IF', ans: 'in case', rule: 'In case + Hiện tại đơn = chuẩn bị trước để phòng ngừa rủi ro; khác với if (xảy ra rồi mới phản ứng).' },
    { id: 'gc-b2-11', unit: 'b2-11', front: 'It was ___ heavy cargo that no forklift was ___ (đủ mạnh) to lift it.', key: 'SUCH & ENOUGH', ans: 'such / strong enough', rule: 'Such + adj + N không đếm được + that; Adj/Adv + enough (enough đứng sau tính từ).' },
    { id: 'gc-b2-13', unit: 'b2-13', front: 'The container seal is intact, so thieves ___ (chắc chắn đã không thể mở) it en route.', key: 'PAST DEDUCTION', ans: "can't have opened / couldn't have opened", rule: 'Suy đoán phủ định chắc chắn về quá khứ dùng can’t / couldn’t + have + V3 (không dùng mustn’t have).' },
    { id: 'gc-b2-15', unit: 'b2-15', front: 'We ___ the defective valves ___ (thuê thay thế) by a certified technician yesterday.', key: 'CAUSATIVE', ans: 'had/got ... replaced', rule: 'Thể sai khiến bị động: have / get + Vật + V3 (past participle).' },
    { id: 'gc-b2-17', unit: 'b2-17', front: 'We look forward to ___ (receive) your quote, and please remember ___ (attach) the C/O.', key: 'V-ING vs TO-V', ans: 'receiving / to attach', rule: 'Look forward to + V-ing ("to" là giới từ); remember + to V = nhớ việc phải làm.' },
    { id: 'gc-b2-19', unit: 'b2-19', front: 'Could you tell me when ___ (con tàu sẽ cập bến)? Nobody called, ___ (tag)?', key: 'INDIRECT & TAG', ans: 'the vessel will berth · did they', rule: 'Câu hỏi gián tiếp giữ trật tự xuôi S + V; chủ ngữ phủ định (Nobody) đi với câu hỏi đuôi khẳng định (did they?).' },
    { id: 'gc-b2-21', unit: 'b2-21', front: 'The vendor denied ___ (deliver) substandard steel and asked where ___ (kho ở đâu).', key: 'REPORTING', ans: 'delivering / the warehouse was', rule: 'Deny/admit/suggest + V-ing; câu hỏi tường thuật lùi thì và giữ trật tự xuôi S + V.' },
    { id: 'gc-b2-23', unit: 'b2-23', front: 'Cat Lai port, ___ handles huge volume, was busy. ___ (Check) carefully, the B/L showed no error.', key: 'RELATIVE & PARTICIPLE', ans: 'which / Checked', rule: 'Sau dấu phẩy cấm dùng that (dùng which); B/L được kiểm tra nên dùng phân từ bị động Checked.' },
    { id: 'gc-b2-25', unit: 'b2-25', front: 'I wish we ___ (lock) in the rate last month! ___ (Mặc dù) the rain, the truck arrived.', key: 'WISH & DESPITE', ans: 'had locked · Despite / In spite of', rule: 'Tiếc nuối quá khứ dùng wish + had V3; trước cụm danh từ dùng Despite (không có of) hoặc In spite of.' },
    { id: 'gc-b2-27', unit: 'b2-27', front: 'No sooner ___ (cont vừa tới) ___ customs selected it for inspection.', key: 'INVERSION', ans: 'had the container arrived · than', rule: 'No sooner + had + S + V3 + than + S + V2 (Hardly mới đi với when).' },
    { id: 'gc-c1-01', unit: 'c1c2-01', front: 'Although they reply late, they ___ (nhấn mạnh: thực sự có gửi) full reports, and he ___ (tạm thời cư xử cứng nhắc) today.', key: 'EMPHATIC & BEING', ans: 'do send · is being stubborn/rigid', rule: 'Do/does + V nguyên mẫu để nhấn mạnh sự tương phản; be being + adj chỉ hành vi tạm thời có chủ ý.' },
    { id: 'gc-c1-03', unit: 'c1c2-03', front: 'We ___ (suýt nữa thì ký) the contract, and I ___ (muốn hỏi khéo) if you could extend Net 45.', key: 'POLITE PAST', ans: 'were on the point of signing · was wondering', rule: 'be on the point/verge of + V-ing; lùi về quá khứ tiếp diễn (I was wondering if you could...) tạo sắc thái cực kỳ lịch thiệp.' },
    { id: 'gc-c1-05', unit: 'c1c2-05', front: 'All drivers ___ (bắt buộc phải đeo – trang trọng) vests, and the vessel is ___ (dự kiến theo lịch) berth at 06:00.', key: 'BE TO & DUE TO', ans: 'are to wear · due to', rule: 'be to + V dùng cho quy định/chỉ thị trang trọng; be due to + V dùng cho lịch trình dự kiến.' },
    { id: 'gc-c1-07', unit: 'c1c2-07', front: 'Viết lại với RUMOUR: Rumour has it that the carrier cancelled three Asia-Europe sailings.', key: 'PASSIVE REPORT', ans: 'The carrier is rumoured to have cancelled...', rule: 'Chủ ngữ + be rumoured/alleged/thought + to have V3 cho sự việc đã xảy ra trước thời điểm đưa tin.' },
    { id: 'gc-c1-09', unit: 'c1c2-09', front: 'We ___ (đã đặt cọc thừa dù không cần) vs We ___ (biết không cần nên đã không đặt cọc).', key: 'NEEDN’T HAVE', ans: "needn't have paid a deposit vs didn't need to pay a deposit", rule: 'needn’t have + V3 = đã làm rồi mới biết thừa; didn’t need to + V = không cần nên đã không làm.' },
    { id: 'gc-c1-11', unit: 'c1c2-11', front: 'Đảo ngữ: If our team had not pre-cleared the cargo... / If you need help...', key: 'INVERTED IF', ans: 'Had our team not pre-cleared... / Should you need help...', rule: 'Đảo Had / Were / Should lên đầu, bỏ If, và luôn đặt "not" SAU chủ ngữ (không viết Hadn’t).' },
    { id: 'gc-c1-13', unit: 'c1c2-13', front: 'It’s high time we ___ (renegotiate) the SLA, and I’d rather you ___ (not share) this quote.', key: 'UNREAL TIME', ans: "renegotiated · didn't share", rule: 'It’s high/about time + S + V2; would rather + S (khác chủ ngữ) + V2 cho mong muốn ở hiện tại/tương lai.' },
    { id: 'gc-c1-15', unit: 'c1c2-15', front: 'Sửa lỗi: The audit report was [very spotless], and the crew worked [hardly] all night.', key: 'MODIFIERS C1', ans: 'absolutely/completely spotless · hard', rule: 'Tính từ tuyệt đối (spotless, exhausted, impossible) đi với absolutely/utterly; hard = chăm chỉ, hardly = hầu như không.' },
    { id: 'gc-c1-17', unit: 'c1c2-17', front: 'Strict ___ (mặc dù nghiêm ngặt) the audit was, we passed under a contract ___ (theo đó) SLA is 98%.', key: 'CONCESSION & WHEREBY', ans: 'as / though · whereby', rule: 'Adj + as/though + S + V (cấm dùng although); whereby (= by which) đi sau agreement/contract/system.' },
    { id: 'gc-c1-19', unit: 'c1c2-19', front: 'Not until the vessel berthed ___ (chúng tôi mới nhận ra) the weight mismatch. Little ___ (họ biết)...', key: 'NOT UNTIL & LITTLE', ans: 'did we realise · did they know', rule: 'Not until... đảo ngữ ở mệnh đề chính phía sau; Little đứng đầu câu mang nghĩa phủ định -> đảo trợ động từ.' },
    { id: 'gc-c1-21', unit: 'c1c2-21', front: 'Sửa lỗi: A [forty-feet] container suffered a [three-days] delay; we need [analysing] costs.', key: 'NOUN PHRASE C1', ans: 'forty-foot · three-day · an analysis of', rule: 'Danh từ ghép định lượng làm tính từ luôn ở số ít (40-foot, 3-day); ưu tiên danh từ hóa (an analysis of...).' },
    { id: 'gc-c1-23', unit: 'c1c2-23', front: 'Our policy demands that every PO ___ (be) approved, and congestion made ___ hard to deliver.', key: 'SUBJUNCTIVE & IT', ans: 'be · it', rule: 'Mandative subjunctive: demand/insist/essential that + S + V nguyên mẫu (be); make/find + it + adj + to V.' },
    { id: 'gc-c1-25', unit: 'c1c2-25', front: 'We discussed ___ (liệu có nên chuyển) to FOB, and they apologised ___ (vì đã gửi trễ) the B/L.', key: 'WHETHER & PREP', ans: 'whether to switch · for sending / having sent', rule: 'Trước to-V và sau giới từ chỉ dùng whether (cấm dùng if); apologise for / accuse of + V-ing.' }
  ];

  return {
    DOMAINS: DOMAINS,
    UNIT_META: UNIT_META,
    EDGES: EDGES,
    ERROR_RULES: ERROR_RULES,
    BLUEPRINTS: BLUEPRINTS,
    SENTENCE_BUILDER: SENTENCE_BUILDER,
    REAL_LIFE: REAL_LIFE,
    GRAMMAR_CARDS_SEED: GRAMMAR_CARDS_SEED
  };
})();
