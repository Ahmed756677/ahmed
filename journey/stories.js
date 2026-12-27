import { text } from './language.js';
import { spacing } from './places.js';

// These are stories and riddles created for the journey. All distances are
// measured in the local game world. The second coordinate follows the trail.
const words=pair=>text(...pair.split('|'));
function site(x,along,model,place,action,hint) {
  return {x,along,model,site:words(place),action:words(action),clue:words(hint)};
}
function puzzle(type,labels,answer,prompt) {
  return {type,options:labels.map(words),answer,prompt:words(prompt),
    length:type==='balance'?answer.reduce((a,b)=>a+b):answer.length};
}
function story(id,title,summary,first,last,challenge,artefact,reward) {
  return {id,title:words(title),summary:words(summary),sites:[first,last],
    puzzle:challenge,artefact:words(artefact),reward:words(reward),secret:false};
}
function hidden(id,title,point,artefact,reward) {
  return {id,title:words(title),summary:point.clue,sites:[point],puzzle:null,
    artefact:words(artefact),reward:words(reward),secret:true};
}
const compass=['North|شمال','East|شرق','South|جنوب','West|غرب'];
const lights=['Amber|كهرماني','Blue|أزرق','White|أبيض'];
const cloth=['Diamond|معيّن','Stripe|خط','Triangle|مثلث'];

export const stories=[
  [
    story('spring','The thirsty orchard|البستان العطشان',
      'The youngest palms have gone dry. Follow a water keeper’s tally to the distributor.|جفّت فسائل البستان. اتبع علامات السقّاء حتى مقسّم الماء.',
      site(-3.59,-19,'jars','Clay jars|جرار الفخار','Read the water marks|اقرأ علامات الماء','Look for the jars on the near bank before the wheel.|ابحث عن جرار على ضفة الساقية قبل العجلة.'),
      site(-2.8,13,'sluice','Three channels|المجاري الثلاثة','Divide the water|وزّع الماء','Keep the canal on your left and pass the wheel. Three spouts face the palms.|خلّ الساقية على يسارك وتجاوز العجلة إلى ثلاث فوهات تحت النخل.'),
      puzzle('balance',['Seedlings|الفسائل','Date palms|النخيل','Mint|النعناع'],[3,2,1],
        'Six measures. The mint needs one. Give the seedlings one more than the date palms.|ست حصص. للنعناع حصة واحدة وللفسائل حصة أكثر من النخيل.'),
      'Water keeper’s seal|ختم السقّاء','Water spills from the three spouts. A mint leaf floats down the middle channel.|اندفع الماء من الفوهات الثلاث وحملت الساقية الوسطى ورقة نعناع.'),
    story('harvest','The last harvest|آخر الجَني',
      'A date seller left three crates with their labels turned inwards. Find the marks on her baskets.|وصلت صناديق التمر وعلاماتها للداخل. تفحّص نقوش سلال البائعة.',
      site(5.95,-19,'basket','Market baskets|سلال السوق','Inspect the weave|تأمّل الخوص','The baskets are just before the first striped awning.|السلال قبل أول مظلّة مخططة.'),
      site(5,21,'chest','Caravan crates|صناديق القافلة','Set the seals|رتّب الأختام','Find the wooden chest on the market side of the great gate.|ابحث عن الصندوق الخشبي جهة السوق قبل البوابة.'),
      puzzle('dials',['Leaf|سعفة','Sun|شمس','Date|تمرة'],[1,0,2],
        'Crate 2 bears a leaf. The sun comes before the date. Use each seal once.|السعفة على الصندوق ٢. الشمس قبل التمرة. استخدم كل ختم مرة.'),
      'Palm-fibre seal|ختم من الليف','The latch lifts. Under the dates is a spare woven sling for the next harvest.|انفتح القفل. تحت التمر حبل تسلّق من الليف للموسم القادم.'),
    hidden('bridge','The potter’s thumbprint|بصمة الفخّار',
      site(-11.75,2,'pot','Western bank|الضفة الغربية','Turn the little pot|اقلب الجرّة','Cross the middle footbridge. A single pot sits on the far bank.|اعبر الجسر الأوسط، ثم فتّش عن جرّة وحيدة على الضفّة الثانية.'),
      'Thumbprint in clay|بصمة على الطين','A tiny print sits beside a larger one. The potter let a child sign the work.|بصمة صغيرة بجانب أخرى كبيرة. ترك الفخّار لطفل فرصة توقيع العمل.'),
    hidden('north-gate','Between two shadows|بين ظلّين',
      site(3.7,36,'stone','Beyond the gate|خلف البوابة','Brush off the dust|انفض الغبار','Ride through the gate and search to the right of the path, near the first palms.|اعبر البوابة وفتّش يمين الطريق عند أول النخل.'),
      'Carved date stone|نواة منقوشة','A date stone etched with eight dots fits in a groove in your saddle.|نواة عليها ثماني نقاط تستقر في تجويف من السرج.')
  ],
  [
    story('beacon','A light on the pier|ضوء على الرصيف',
      'A fishing boat is trying to find its berth. Read the lamp code and send the reply.|قارب صيد يبحث عن مرساه. اقرأ شيفرة الفانوس وأرسل الرد.',
      site(4.2,-23,'net','Net rack|حامل الشباك','Unroll the pennant|افرد الراية','Follow the seaward railing to the net on a wooden rack.|اتبع السور المطل على الخليج حتى الشبكة المعلّقة.'),
      site(4.65,18,'beacon','Harbour signal|إشارة الميناء','Send the signal|أرسل الإشارة','Stay by the water past the tower. Find the glass lamp on three legs.|تابع بمحاذاة البحر بعد البرج حتى المصباح الزجاجي على ثلاث أرجل.'),
      puzzle('sequence',lights,[2,1,1,0],'Start with white, flash blue twice, finish with amber.|ابدأ بالأبيض، أومض بالأزرق مرتين واختم بالكهرماني.'),
      'Harbour pennant|راية المرسى','A lamp answers across the Gulf. The skiff turns towards the pier.|ردّ مصباح من الخليج وانعطف القارب نحو الرصيف.'),
    story('pearls','Pearls for three sisters|لآلئ الأخوات',
      'A diver promised a string of pearls to each daughter. Help divide his find.|وعد الغوّاص كل بنت بعقد. ساعده في تقسيم اللآلئ.',
      site(-7.1,-15,'basket','Diver’s basket|دَيّين الغوّاص','Lift the shells|ارفع المحار','Search inland opposite the fishing nets for a round basket.|ابحث عن سلّة مستديرة مقابل الشباك، بعيدًا عن الماء.'),
      site(-7.5,15,'scales','Pearl scales|ميزان اللؤلؤ','Weigh the pearls|زِن اللآلئ','The small brass balance is on the garden side, north of the tower.|الميزان النحاسي الصغير جهة الحديقة شمال البرج.'),
      puzzle('balance',['Eldest|الكبرى','Middle|الوسطى','Youngest|الصغرى'],[2,4,3],
        'Nine pearls. The middle sister gets twice as many as the eldest. The youngest gets three.|تسع لآلئ. للوسطى ضعف نصيب الكبرى، وللصغرى ثلاث.'),
      'Pearl button|زرّ لؤلؤي','The pans balance. Three strings of different lengths circle the same velvet cushion.|استقر الميزان والتفّت العقود الثلاثة حول وسادة مخملية.'),
    hidden('shell','The whistling shell|صدفة الريح',
      site(4.35,33,'shell','North seawall|السور الشمالي','Listen at the shell|أنصت للصدفة','Follow the sea wall past the signal until the pavement bends.|واصل بجانب البحر بعد الإشارة حتى انحناءة الممشى.'),
      'Spiral shell|صدفة حلزونية','A hole in the spiral whistles when the sea breeze turns.|صفّر ثقب في الصدفة مع تغيّر النسيم.'),
    hidden('diver','The diver’s weight|ثقل الغوّاص',
      site(-12.6,-25.5,'stone','Inland garden|الحديقة الداخلية','Read the initials|اقرأ الحروف','From the entrance, leave the water behind and head west through the garden.|من المدخل خلّ البحر خلفك واتجه غربًا عبر الحديقة.'),
      'Notched stone|حجر محزوز','Three small grooves mark three trips home. The fourth is only half cut.|ثلاث حزوز لثلاث عودات. الحز الرابع لم يكتمل.')
  ],
  [
    story('coffee','The roaster’s rhythm|إيقاع المحماس',
      'A guest is approaching the tents. Find the roaster’s instructions and prepare the coffee.|ضيف يقترب من الخيام. اجمع وصية الحَمّاس وجهّز القهوة.',
      site(-6.6,-15,'coffee','Roasting pan|المحماس','Check the roast|تفقّد البن','Take the left fork before the fire. Look for a pot with a long spout.|انعطف يسارًا قبل النار نحو الدلّة ذات المصب الطويل.'),
      site(-7.8,4,'mortar','Brass mortar|النجر النحاسي','Pound the coffee|دقّ القهوة','Behind the camp, a brass mortar sits beside a woven rug.|خلف المخيم نجر نحاسي بجانب بساط منسوج.'),
      puzzle('sequence',['Rim|الحافة','Centre|الوسط','Handle|المقبض'],[1,1,0,2],
        'Two deep knocks in the centre. Tap the rim and rest the pestle on the handle.|دقّتان في الوسط، طرقة على الحافة، ثم ضع المدقّ على المقبض.'),
      'Roaster’s spoon|ملعقة المحماس','The coffee is ready. A wisp of steam rises above a clean cup for the guest.|جهزت القهوة وارتفع البخار فوق فنجال الضيف.'),
    story('loom','A missing thread|الخيط الناقص',
      'A band of saddle cloth has come loose. Recover the missing pattern from a cushion.|انفك شريط من قماش السرج. استعد النقش الناقص من الوسادة.',
      site(6.8,-18,'cloth','Dyed wool|صوف مصبوغ','Study the border|افحص الحاشية','Find the folded striped cloth to the right before the mud houses.|يمين المدخل، قبل البيوت الطينية، قطعة مخطّطة مطوية.'),
      site(7.4,9,'loom','Sadu loom|نول السدو','Thread the loom|أعد الخيط','A standing loom faces the narrow approach to the village.|النول الخشبي مقابل المدخل الضيق للقرية.'),
      puzzle('dials',cloth,[0,2,0],'The band is symmetrical. Frame one triangle with a diamond on either side.|الشريط متماثل. ضع مثلثًا بين معيّنين.'),
      'Woven rein|عنان منسوج','A new band stretches between the two poles. The central triangle points towards the camp.|امتد النسيج بين العمودين وأشار المثلث الأوسط إلى المخيّم.'),
    hidden('guest','One extra cup|فنجال زائد',
      site(-17,-4,'cup','West of camp|غرب المخيم','Lift the cup|ارفع الفنجال','Circle the camp on the far side of the black tent.|دُر حول المخيم إلى الطرف البعيد من بيت الشَّعر.'),
      'Cup with a blue rim|فنجال أزرق الحافة','A small cup stood apart, waiting for a traveller without an invitation.|بقي فنجال وحده بانتظار عابر لم تصله دعوة.'),
    hidden('cache','In the wind’s wake|أثر الريح',
      site(6.1,34,'pot','Far lane|الدرب البعيد','Open the clay lid|ارفع الغطاء','Beyond the village throat, look right for a pot tucked out of the wind.|بعد أضيق جزء في القرية ابحث يمينًا عن جرّة محمية من الريح.'),
      'Sand vial|قارورة رمل','A sealed vial holds two bands of sand, one pale and one the colour of embers.|تحبس القارورة طبقتين من الرمل، فاتحة وأخرى بلون الجمر.')
  ],
  [
    story('perch','A perch for the scout|وكر الكشّاف',
      'A handler has left his marker facing the wrong pass. Read the trail and turn the vanes.|انحرفت علامة الصقّار عن الممر. اقرأ المسار واضبط الريشات.',
      site(-9,-18,'perch','Leather perch|الوكر الجلدي','Untie the jess|فكّ السبوق','The leather rest stands left of the approach among the rocks.|الوكر على يسار الطريق بين الصخور.'),
      site(7.8,24,'compass','Rocky saddle|عقبة الجبل','Turn the vanes|وجّه الريشات','Ride through the gap between the rocks. The brass vanes are on the right.|اعبر الفجوة بين الصخور، ثم اتجه للريشات النحاسية يمينًا.'),
      puzzle('dials',compass,[1,0,3],'Start at sunrise, then turn a quarter turn left twice.|ابدأ بجهة الشروق. اتجه ربع دورة لليسار ثم ربع دورة أخرى لليسار.'),
      'Falconer’s jess|سبوق الصقّار','The vanes catch the wind. A pale feather comes loose from a buckle.|التقطت الريشات الريح وانفلتت ريشة فاتحة من المشبك.'),
    story('watch','The watchman’s answer|جواب الحارس',
      'The lookout above the pass is waiting for an answer from the valley.|ينتظر حارس الممر جوابًا من الوادي.',
      site(9.5,-9,'beacon','Lower lookout|المرقب السفلي','Read the shutters|تفحّص المصاريع','Look for a shuttered lamp at the foot of the rocks to the right.|ابحث عن فانوس بمصاريع عند سفح الصخور يمينًا.'),
      site(-10,25,'beacon','West lookout|المرقب الغربي','Answer the watch|أجب الحارس','Cross the pass. Follow the western rock wall to another signal lantern.|اعبر الممر واتبع الجدار الصخري الغربي حتى الفانوس الثاني.'),
      puzzle('sequence',lights,[0,2,1,0],'Amber guards both ends. White comes immediately before blue.|الكهرماني في البداية والنهاية والأبيض يسبق الأزرق مباشرة.'),
      'Watchman’s pin|دبوس الحارس','The two lamps mark a safe route through the granite.|أضاء الفانوسان طريقًا بين صخور الجرانيت.'),
    hidden('talon','A trace in the stone|أثر على الحجر',
      site(-13,-2,'stone','Under the ledge|تحت الحافة','Trace the grooves|تتبّع الأخاديد','Look west of the falconer where the dark rocks almost touch the trail.|غرب الصقّار، عند اقتراب الصخور الدّاكنة من الدرب.'),
      'Bronze claw|مخلب برونزي','A bronze hook made the marks. A broken leather loop still clings to it.|صنع خطّاف صغير تلك الخدوش. ما زالت قطعة جلد عالقة به.'),
    hidden('goats','A shepherd’s bell|جرس الراعي',
      site(13.6,34,'bell','High pasture|المرعى المرتفع','Turn the bell|اقلب الجرس','Beyond the pass, ride far to the right into the open pasture.|بعد الممر اتجه إلى أقصى يمين المرعى المفتوح.'),
      'Copper bell|جرس نحاسي','A tuft of dark wool is caught in the clasp.|خصلة صوف داكنة ما زالت عالقة في المشبك.')
  ],
  [
    story('shadows','The short shadow|الظل القصير',
      'A surveyor has left a string and three marks beneath the sandstone. Set the shadow dial.|ترك مسّاح خيطًا وثلاث علامات تحت الصخر الرملي. اضبط قرص الظل.',
      site(8.5,-23,'stone','Survey stone|حجر القياس','Read the notches|اقرأ الحزوز','Search the clear ground on the right before the arch.|في الأرض المفتوحة يمينًا قبل القوس.'),
      site(-10,6,'compass','Valley sundial|مزولة الوادي','Align the dial|اضبط المزولة','Ride past the arch and turn towards the left canyon wall.|تجاوز القوس وانعطف إلى جدار الوادي الأيسر.'),
      puzzle('dials',['Long|طويل','Short|قصير','Medium|متوسط'],[0,2,1],
        'Order three morning shadows as the sun climbs. Start with the longest.|رتّب ظلال الصباح الثلاثة مع ارتفاع الشمس، بدءًا بالأطول.'),
      'Brass gnomon|شاخص نحاسي','The needle settles over the last notch. A thin line runs through all three marks.|استقر الشاخص فوق الحزّ الأخير ومرّ خط رفيع بالعلامات الثلاث.'),
    story('echo','The canyon replies|ردّ الوادي',
      'A hollow rock returns the last four knocks in reverse. Send them back.|تعيد صخرة مجوّفة آخر أربع طرقات بترتيب معكوس. أرسلها ثانية.',
      site(-6.4,-22,'stone','Echo stone|حجر الصدى','Feel the ridges|المس النتوءات','Find the low stack of stones on the left as the canyon opens.|ابحث عن رُجم صغير يسار الطريق عند اتساع الوادي.'),
      site(10,31,'bell','Echo chamber|موضع الصدى','Tap the stones|اطرق الصخور','Go past the narrow bend and look right for three hanging stones.|بعد المنعطف الضيّق ابحث يمينًا عن ثلاثة أحجار معلّقة.'),
      puzzle('sequence',['Small|صغير','Medium|متوسط','Large|كبير'],[2,1,0,1],
        'You felt medium, small, medium, large. Play the reverse order.|كان الترتيب متوسط، صغير، متوسط، كبير. اطرق بالعكس.'),
      'Polished sandstone|حجر رملي مصقول','The last note fades and one bright seam appears on the stone.|خفت آخر صوت وظهر عرق لامع في الصخر.'),
    hidden('shade','Caravan shade|ظل القافلة',
      site(-15,11,'cloth','Shaded recess|تجويف مظلل','Unfold the corner|افرد الطرف','Follow the western cliff around the sundial until the path narrows.|تتبّع الجرف الغربي حول المزولة حتى يضيق الممر.'),
      'Striped cloth|قماش مخطّط','A scrap of cloth still holds a pinch of red sand in its fold.|بقي قليل من الرمل الأحمر في ثنية القماش.'),
    hidden('window','A window in the valley|نافذة الوادي',
      site(14.2,-13,'pot','Eastern recess|التجويف الشرقي','Inspect the shard|تأمّل الكسرة','A little clay rim peeks out where the eastern wall first draws close.|حافة طينية تبرز عند أول اقتراب للجرف الشرقي.'),
      'Painted fragment|كسرة ملوّنة','A thin band of ochre curls back on itself in the shape of the arch.|انحنى خط المغرة على الكسرة فرسم شكل القوس.')
  ],
  [
    story('shutters','A breeze through Al Balad|نسمة في البلد',
      'An apprentice needs help setting three roshan shutters to catch the sea breeze.|يحتاج صبي النجّار مساعدة في ضبط مصاريع الروشان لاستقبال النسيم.',
      site(-5.8,-13,'loom','Carpenter’s frame|إطار النجّار','Read the joinery|اقرأ تعشيق الخشب','Look for a small frame against the houses on the left.|إطار صغير عند البيوت على اليسار.'),
      site(5.5,9.8,'shutter','Blue roshan|الروشان الأزرق','Set the shutters|اضبط المصاريع','Follow the opposite row of houses to the blue sample shutters.|تتبّع صفّ البيوت المقابل حتى نموذج المصاريع الزرقاء.'),
      puzzle('dials',['Open|مفتوح','Closed|مغلق','Half|موارب'],[2,0,1],
        'Open the middle panel. Close number 3. Leave the remaining one half open.|افتح الوسط وأغلق رقم ٣ واترك المصراع الباقي مواربًا.'),
      'Carved peg|وتد محفور','The shutters swing open. The brass stops hold each slat in place.|تحرّكت المصاريع وثبّتت القطع النحاسية كل شريحة في مكانها.'),
    story('cargo','The spice merchant|تاجر البهارات',
      'A ship has delivered three kinds of spice in unmarked sacks. Weigh the order.|وصلت السفينة بأكياس بهارات بلا علامات. زِن طلب التاجر.',
      site(6.5,-14,'jars','Spice stall|بسطة البهارات','Read the order|اقرأ الطلب','Three jars stand together at the first stall on the right.|ثلاث جرار متجاورة عند أول بسطة على اليمين.'),
      site(-5,15,'scales','Merchant’s balance|ميزان التاجر','Fill the bags|املأ الأكياس','The brass pans are beside the left row of houses before the arch.|كفّتا الميزان أمام بيوت اليسار قبل القوس.'),
      puzzle('balance',['Clove|قرنفل','Cinnamon|قرفة','Cardamom|هيل'],[1,3,4],
        'Eight scoops. One scoop of cloves, three of cinnamon, the rest cardamom.|ثماني مغارف. واحدة للقرنفل وثلاث للقرفة، والباقي هيل.'),
      'Spice measure|مكيال البهار','The balance comes level. A scent of cardamom escapes from the last sack.|تساوت الكفّتان وفاحت رائحة الهيل من الكيس الأخير.'),
    hidden('cat','A cat’s way home|طريق القط',
      site(-10.7,6.8,'cup','Side alley|الزقاق الجانبي','Look inside the bowl|تفقّد الصحن','Explore the break in the left row of houses, beyond the lantern.|ادخل الفتحة بين بيوت اليسار بعد الفانوس.'),
      'Glazed bowl|صحن مزجّج','Two little paw prints cross the glaze, left there while it was wet.|خطوتان صغيرتان على الطلاء تركهما القط قبل أن يجف.'),
    hidden('ticket','The last crossing|آخر عبور',
      site(10.2,34,'chest','Quay approach|مدخل الرصيف','Check the pocket|فتّش الجيب','Beyond the covered passage, look to the right along the road to the quay.|بعد الممر المسقوف، اتجه يمين طريق المرسى.'),
      'Pier token|قطعة عبور','A small brass disk shows a sail on one face and a crescent on the other.|قرص نحاسي يحمل شراعًا على وجه وهلالًا على الآخر.')
  ],
  [
    story('fairway','The reef passage|ممرّ الشعاب',
      'An old chart marks a channel through the reef. Sail from the net to the beacon.|تدلّ خريطة قديمة على ممر بين الشعاب. أبحر من الشبكة إلى المنارة.',
      site(-9,-29,'net','Net float|عوّامة الشباك','Haul the chart aboard|ارفع الخريطة للقارب','A net float drifts to port just behind the starting berth.|عوّامة شبكة يسار القارب، خلف مرسى البداية بقليل.'),
      site(17,18,'beacon','Outer buoy|العوّامة الخارجية','Set the signal|اضبط الإشارة','Cross diagonally to the tall marker on the far right of the reef.|اقطع الماء قطريًا نحو العلامة العالية يمين الشعاب.'),
      puzzle('sequence',lights,[1,2,0,1],
        'The blue sea surrounds a white sail followed by an amber lamp.|البحر الأزرق يحيط بشراع أبيض يتبعه فانوس كهرماني.'),
      'Pilot’s chart|خريطة الربّان','The outer lamp comes alive, marking the channel between two banks of coral.|اشتعل ضوء العوّامة الخارجية وحدّد طريقًا بين صفّين من المرجان.'),
    story('current','The drifting parcel|الصرّة العائمة',
      'A parcel tied to a wooden float bears three bearings. Find its owner’s mooring.|على صرّة مربوطة بعوّامة خشبية ثلاث جهات. ابحث عن مربط صاحبها.',
      site(15,-21,'chest','Parcel float|عوّامة الطرد','Undo the rope|فكّ الحبل','Sail right, away from the island, to a box on a little raft.|أبحر يمينًا بعيدًا عن الجزيرة إلى صندوق على طوف صغير.'),
      site(-19,12,'compass','Channel mooring|مربط الممر','Reconstruct the course|استعد الاتجاهات','Head west across the open water to the compass float north of the island.|اعبر المياه غربًا إلى عوّامة البوصلة شمال الجزيرة.'),
      puzzle('dials',compass,[2,3,0],'Begin due south. Make two successive quarter turns to starboard.|ابدأ جنوبًا. خذ ربع دورة لليمين ثم ربع دورة أخرى لليمين.'),
      'Knotted cord|حبل معقود','The compass locks into place. The parcel is secure above the swell.|ثبتت البوصلة وباتت الصرّة آمنة فوق الموج.'),
    hidden('coral','Pearl of the shallows|لؤلؤة الضحضاح',
      site(25,-39,'shell','Eastern shallows|المياه الضحلة شرقًا','Raise the shell|ارفع الصدفة','Sail back towards the southern shore. Look east of the jetty among the shallows.|عُد نحو الساحل الجنوبي وابحث شرق الرصيف في المياه الضحلة.'),
      'Empty oyster|محارة فارغة','A thin ring of mother-of-pearl shines inside the empty shell.|حلقة من عرق اللؤلؤ تلمع في المحارة الفارغة.'),
    hidden('bottle','A bottle at sea|رسالة في زجاجة',
      site(-18,40,'pot','Northern channel|الممر الشمالي','Unstopper the bottle|افتح القارورة','Pass the little northern reef on its left. A bottle is tied to a plank.|مرّ يسار الشِعب الشمالي الصغير. قارورة مربوطة بلوح خشب.'),
      'Chart fragment|قصاصة خريطة','A line on the scrap ends at a tree on top of a mountain.|ينتهي خطّ القصاصة عند شجرة فوق جبل.')
  ],
  [
    story('cloud','The fog line|حدّ الضباب',
      'The cloud bank is rising. Link two watch posts above the valley.|يرتفع الضباب. صِل بين نقطتي الحراسة أعلى الوادي.',
      site(-8.3,-24,'beacon','Valley post|نقطة الوادي','Read the flags|اقرأ الأعلام','The first post stands at the left edge of the approach.|النقطة الأولى عند الحافة اليسرى للمدخل.'),
      site(-6.6,31,'beacon','Upper post|النقطة العليا','Repeat the code|كرّر الرمز','Continue uphill. Stay left of the path before the terrace.|تابع الصعود والتزم يسار الدرب قبل المطل.'),
      puzzle('sequence',['Flag|راية','Bell|جرس','Lamp|فانوس'],[1,0,2,1],
        'A bell opens and closes the call. Between them, raise a flag and light a lamp.|ابدأ واختم بالجرس. بين الدقّتين ارفع راية ثم أشعل فانوسًا.'),
      'Lookout badge|شارة المرقب','The upper lamp glows through the mist. The lower post answers.|سطع الفانوس الأعلى في الضباب وأجابته النقطة السفلى.'),
    story('hives','The mountain apiary|منحل الجبل',
      'A beekeeper needs to divide the honey between travellers, the village and her family.|تريد نحّالة تقسيم عسلها بين العابرين والقرية وأهل بيتها.',
      site(7,-11,'hive','Log hives|خلايا الجذوع','Count the combs|عُدّ الأقراص','Search the right slope below the chimes for hollow logs.|ابحث يمينًا تحت الأجراس عن جذوع مجوفة.'),
      site(5.9,18,'jars','Honey jars|جرار العسل','Fill the jars|املأ الجرار','On the right just beyond the houses, look for a low shelf of jars.|يمين الدرب بعد البيوت مباشرة رفّ منخفض عليه جرار.'),
      puzzle('balance',['Guests|الضيوف','Village|القرية','Family|الأهل'],[2,3,2],
        'Seven jars. Save three for the village and share the rest equally.|سبع جرار. اترك ثلاثًا للقرية واقسم الباقي بالتساوي.'),
      'Beeswax seal|ختم شمع العسل','The last lid is sealed in wax. A little honey clings to its rim.|أُغلق آخر غطاء بالشمع وعلقت قطرة عسل بالحافة.'),
    hidden('juniper','A violet petal|بتلة بنفسجية',
      site(-9.4,11,'basket','Tree hollow|جوف الشجرة','Check the basket|تفقّد السلّة','Before the high post, search beneath the trees to the left.|قبل نقطة الحراسة العليا، فتّش تحت الأشجار يسارًا.'),
      'Pressed blossom|زهرة مجففة','A violet blossom lies between two leaves in a tiny basket.|زهرة بنفسجية بين ورقتين في سلّة صغيرة.'),
    hidden('return','Before take-off|قبل الإقلاع',
      site(8.4,46,'perch','Last ledge|الحافة الأخيرة','Recover the feather|خذ الريشة','Turn right near the last bend, before reaching the take-off rail.|انعطف يمينًا عند آخر منعطف قبل سور الإقلاع.'),
      'Flight feather|ريشة طيران','A long feather rests against the leather. Its pale tip points back down the valley.|ريشة طويلة على الجلد. طرفها الفاتح يشير إلى قاع الوادي.')
  ]
];
for (const [index,area] of stories.entries()) {
  for (const [column,task] of area.entries()) {
    task.index=index;
    // Columns on a keepsake sheet follow the two quests and two secrets.
    task.slot=index*4+column;
    for (const point of task.sites)point.s=index*spacing+point.along;
  }
}
export const totalEntries=stories.flat().length;
export const catalogue=new Map(stories.flat().map(item=>[item.id,item]));
