// Movement-specific educational guidance, shared across catalogue variants.
// The two languages are kept together so each cue has the same meaning.
const exerciseGuidance=(()=>{
  const cues={
    chestpress:['Opružanje laktova i vodoravno primicanje nadlaktica. Kontroliraj dubinu potiska i zadrži stabilan oslonac.', 'Elbow extension and horizontal shoulder adduction. Control the depth of the press and maintain stable support.'],
    dip:['Opružanje lakta i potisak ramenog obruča. Zadrži stabilan oslonac šakama i kontroliraj dubinu.','Elbow extension and shoulder-girdle pressing. Maintain secure hand support and control descent depth.'],
    pushup:['Potisak vlastite težine uz kontrolu lopatica i trupa. Prilagodi visinu oslonca za lakšu izvedbu.', 'Bodyweight pressing with scapular and trunk control. Adjust support height to change difficulty.'],
    fly:['Primicanje nadlaktica s gotovo stalnim kutom lakta. Vodi pokret ramenom i izbjegni forsiranje dubine.', 'Shoulder adduction with a nearly constant elbow angle. Lead with the upper arm and avoid forcing depth.'],
    row:['Opružanje ramena, pomicanje lopatica i pregib lakta. Povlači laktove prema trupu bez zamaha.', 'Shoulder extension, scapular movement and elbow flexion. Draw elbows toward the torso without momentum.'],
    pulldown:['Primicanje i opružanje ramena uz pregib lakta. Dopusti kontroliran povratak ruku prema gore.', 'Shoulder adduction and extension with elbow flexion. Allow a controlled overhead return.'],
    pullup:['Podizanje tijela uz rad ramenog obruča i pregibača lakta. Koristi pomoć ako ne možeš kontrolirati cijelo ponavljanje.', 'Lifting the body with the shoulder girdle and elbow flexors. Use assistance when full repetitions are difficult to control.'],
    straightpull:['Opružanje ramena uz blago savijene, stabilne laktove. Ograniči raspon ako se rebra ili leđa pretjerano pomiču.', 'Shoulder extension with softly bent, stable elbows. Limit range if the ribs or lower back move excessively.'],
    shrug:['Podizanje lopatica uz ravne ruke. Kontroliraj spuštanje ramena i izbjegni kruženje pod opterećenjem.', 'Scapular elevation with straight arms. Control the lowering phase and avoid loaded shoulder circles.'],
    pullapart:['Vodoravno odmicanje ramena i kontrola lopatica. Održavaj ravnomjernu napetost trake.', 'Horizontal shoulder abduction and scapular control. Maintain even band tension.'],
    press:['Podizanje nadlaktica iznad glave i opružanje lakta. Zadrži rebra i zdjelicu stabilnima.', 'Overhead shoulder elevation and elbow extension. Keep the ribs and pelvis steady.'],
    raise:['Podizanje nadlaktica s gotovo stalnim kutom lakta. Lagani teret olakšava preciznu putanju.', 'Shoulder elevation with a nearly constant elbow angle. A lighter load helps maintain a precise path.'],
    upright:['Podizanje nadlaktica i pregib lakta. Zadrži ugodnu širinu hvata i visinu podizanja.', 'Shoulder elevation and elbow flexion. Use a comfortable grip width and lifting height.'],
    rotation:['Rotacija nadlaktične kosti uz stabilan lakat. Koristi manji otpor i kontroliran raspon.', 'Humeral rotation with a stable elbow. Use light resistance and a controlled range.'],
    curl:['Pregib lakta. Stabilna nadlaktica i kontrolirano spuštanje zadržavaju opterećenje na pregibačima.', 'Elbow flexion. A steady upper arm and controlled lowering keep the load on the elbow flexors.'],
    extension:['Opružanje lakta. Zadrži položaj nadlaktice i kontroliraj savijanje bez trzaja.', 'Elbow extension. Keep the upper arm steady and control the bending phase.'],
    kickback:['Opružanje lakta uz stabilnu nadlakticu. Smanji teret ako moraš zamahivati ramenom.', 'Elbow extension with a steady upper arm. Reduce the load if the shoulder must swing.'],
    wrist:['Pregibanje ili opružanje ručnog zgloba uz oslonjenu podlakticu. Koristi mali otpor i ugodan raspon.', 'Wrist flexion or extension with a supported forearm. Use light resistance and a comfortable range.'],
    squat:['Istodobno pregibanje i opružanje kukova i koljena. Održavaj stabilno stopalo i kontrolu trupa.', 'Coordinated hip and knee flexion and extension. Maintain a stable foot and controlled trunk.'],
    lunge:['Jednostrani rad kuka i koljena. Kontroliraj ravnotežu i smjer prednjeg koljena.', 'Unilateral hip and knee work. Control balance and the direction of the front knee.'],
    hinge:['Pregib i opružanje u kuku. Pomakni kukove unatrag uz stabilnu kralježnicu i teret blizu tijela.', 'Hip flexion and extension. Move the hips back with a steady spine and load close to the body.'],
    stepup:['Opružanje kuka i koljena oslonjene noge. Kontroliraj spuštanje i nemoj se snažno odgurivati donjom nogom.', 'Hip and knee extension of the supporting leg. Control the descent and avoid pushing excessively with the trailing leg.'],
    bridge:['Opružanje kuka. Dovrši pokret kontrakcijom stražnjice uz kontrolu zdjelice.', 'Hip extension. Finish the movement with the glutes while maintaining pelvic control.'],
    legextension:['Opružanje koljena uz mirno bedro. Kontroliraj povratak i prilagodi raspon.', 'Knee extension with a steady thigh. Control the return and adapt the range.'],
    legcurl:['Pregib koljena uz miran kuk. Kontroliraj spuštanje tereta i izbjegni podizanje zdjelice.', 'Knee flexion with a steady hip. Control lowering and avoid lifting the pelvis.'],
    calf:['Plantarna fleksija gležnja. Podigni petu uz stabilan prednji dio stopala i kontroliraj spuštanje.', 'Ankle plantarflexion. Raise the heel over a stable forefoot and control lowering.'],
    toeRaise:['Dorzalna fleksija gležnja. Podigni prednji dio stopala uz stabilnu petu.', 'Ankle dorsiflexion. Lift the forefoot while maintaining heel support.'],
    hipExtension:['Opružanje kuka. Zadrži zdjelicu mirnom kako pokret ne bi prešao u križa.', 'Hip extension. Keep the pelvis steady to limit compensation through the lower back.'],
    hipAbduction:['Odmicanje kuka. Održavaj zdjelicu stabilnom i kontroliraj povratak noge.', 'Hip abduction. Keep the pelvis stable and control the leg on return.'],
    hipAdduction:['Primicanje kuka. Vodi nogu uz stabilan trup, bez trzaja prema sredini.', 'Hip adduction. Move the leg with a steady trunk and avoid jerking toward the midline.'],
    hipFlexion:['Pregib kuka. Podigni bedro bez zabacivanja trupa.', 'Hip flexion. Raise the thigh without leaning the trunk backward.'],
    crunch:['Pregib trupa uz kontrolu zdjelice. Pokreni rebra prema zdjelici bez povlačenja vrata.', 'Trunk flexion with pelvic control. Bring the ribs toward the pelvis without pulling on the neck.'],
    legraise:['Pregib kuka i stabilizacija trupa. Ograniči spuštanje kada više ne možeš održavati kontrolu zdjelice.', 'Hip flexion and trunk stabilization. Limit lowering when pelvic control is lost.'],
    plankhold:['Stabilizacija trupa i ramenog obruča. Zadrži poravnanje i ravnomjerno disanje.', 'Trunk and shoulder-girdle stabilization. Maintain alignment and steady breathing.'],
    bird:['Kontrola trupa dok se udovi pomiču. Smanji raspon ako dolazi do rotacije zdjelice.', 'Trunk control while the limbs move. Reduce range if the pelvis rotates.'],
    sidebend:['Bočni pregib ili kontrola bočnog položaja trupa. Izbjegni rotaciju i zamah.', 'Lateral trunk flexion or lateral stability. Avoid rotation and momentum.'],
    hollow:['Kontrola opružanja trupa. Odaberi položaj nogu u kojem možeš stabilizirati zdjelicu.', 'Trunk anti-extension control. Choose a leg position that allows pelvic stability.'],
    pallof:['Antirotacijska stabilizacija trupa. Održavaj prsa i kukove usmjerene naprijed.', 'Trunk anti-rotation control. Keep the chest and hips facing forward.'],
    balance:['Kontrola oslonca i ravnoteže. Koristi siguran oslonac pri učenju pokreta.', 'Support and balance control. Use a secure support while learning the movement.'],
    jointMobility:['Aktivan pokret zgloba u ugodnom rasponu. Postupno istražuj opseg bez forsiranja.', 'Active joint movement through a comfortable range. Explore range gradually without forcing it.'],
    spineMobility:['Kontrolirano kretanje kralježnice i trupa. Uskladi pokret s mirnim disanjem.', 'Controlled spine and trunk movement. Coordinate the movement with easy breathing.'],
    shoulderMobility:['Pokretljivost ramenog obruča. Održavaj ugodan raspon i izbjegni nagle pokrete.', 'Shoulder-girdle mobility. Maintain a comfortable range and avoid abrupt motion.'],
    wristMobility:['Kontrolirana pokretljivost šake i zapešća. Povećavaj opseg postupno.', 'Controlled hand and wrist mobility. Increase the range gradually.'],
    carry:['Nošenje ili držanje tereta uz stabilan trup. Održavaj kontroliran hvat i korak.', 'Carrying or holding a load with trunk stability. Maintain a controlled grip and stride.'],
    cardioSteps:['Ritmičan rad nogu i koordinacija. Odaberi tempo u kojem možeš zadržati kontrolu.', 'Rhythmic leg work and coordination. Choose a pace that allows controlled movement.'],
    cardioJumps:['Ritmičan odraz i kontrola doskoka. Počni s manjom amplitudom i mekanim doskokom.', 'Rhythmic takeoff and landing control. Begin with a smaller amplitude and soft landing.'],
    cardioUpper:['Ritmičan pokret gornjeg dijela tijela uz kontrolu trupa. Prilagodi brzinu svojoj toleranciji.', 'Rhythmic upper-body movement with trunk control. Adapt speed to your tolerance.'],
    activeHip:['Aktivni opseg kuka i nogu. Koristi vlastitu mišićnu kontrolu bez zamaha.', 'Active hip and leg range. Use muscular control without momentum.'],
    activeUpper:['Aktivna pokretljivost ramena i ruku. Ne forsiraj krajnji položaj.', 'Active shoulder and arm mobility. Avoid forcing the end position.'],
    activeSpine:['Aktivna pokretljivost vrata i kralježnice. Zadrži gibanje polaganim i ugodnim.', 'Active neck and spine mobility. Keep movement slow and comfortable.'],
    activeAnkle:['Aktivan opseg gležnja uz stabilnu potkoljenicu. Kontroliraj oba smjera.', 'Active ankle range with a steady lower leg. Control both directions.'],
    stretchHip:['Istezanje mišića oko kuka i nogu. Prilagodi položaj prema osjećaju blagog istezanja.', 'Stretching around the hips and legs. Adjust position to a mild stretch sensation.'],
    stretchUpper:['Istezanje ruku i ramenog obruča. Zadrži ugodno disanje i izbjegni forsiranje zgloba.', 'Stretching arms and shoulder girdle. Breathe comfortably and avoid forcing joint range.'],
    stretchSpine:['Istezanje vrata ili trupa. Dovoljan je blag, kontroliran pomak.', 'Stretching the neck or trunk. A gentle, controlled movement is sufficient.'],
    stretchAnkle:['Istezanje stopala i gležnja. Prilagodi opseg bez pritiska kroz bol.', 'Stretching the foot and ankle. Adjust the range without pushing into pain.'],
    poleBasics:['Učenje hvata i položaja uz šipku. Najprije kontroliraj oslonac stopala i položaj ramena.', 'Learning pole grip and setup. Establish foot support and shoulder control first.'],
    poleSpins:['Kontrola rotacije oko šipke i hvata. Vježbaj nisko uz strunjaču i nadzor instruktora.', 'Control rotation around the pole and maintain grip. Practise low with a crash mat and instructor.'],
    poleClimbs:['Koordinacija hvata i oslonca nogu. Prvo uvježbaj siguran povratak na pod.', 'Coordinate grip and leg support. Establish a controlled return to the floor first.'],
    poleConditioning:['Jačanje mišića i kontrole važne za šipku. Napreduj tek kada je hvat stabilan.', 'Develop strength and control for pole work. Progress when grip is stable.'],
    poleFlexibility:['Pokretljivost i kontrola potrebna za položaje na šipci. Izbjegni forsiranje opsega.', 'Range and control for pole positions. Avoid forcing range.']
  };
  const machineFamilies={
    chestPress:'chestpress',chestNeutral:'chestpress',chestIncline:'chestpress',pecDeck:'fly',reverseDeck:'raise',
    shoulderPress:'press',shoulderNeutral:'press',lateralRaise:'raise',rowNeutral:'row',rowWide:'row',
    latWide:'pulldown',latUnder:'pulldown',latClose:'pulldown',preacherCurl:'curl',tricepsDip:'extension',
    legExtension:'legextension',seatedCurl:'legcurl',lyingCurl:'legcurl',legPress:'squat',legPressIncline:'squat',
    hackSquat:'squat',smithSquat:'squat',smithCalf:'calf',hipAbduction:'hipAbduction',hipAdduction:'hipAdduction',
    standingCalf:'calf',seatedCalf:'calf',abCrunch:'crunch',backExtension:'hinge',gluteKickback:'hipExtension',
    hipThrust:'bridge',assistedPullup:'pullup'
  };
  const profiles={
    compound:{
      hr:['2–3 serije × 6–12 kontroliranih ponavljanja','Odmor približno 2–3 minute','Odaberi opterećenje koje dopušta dobru tehniku i nekoliko ponavljanja u rezervi. Postupno dodaj ponavljanje pa mali teret.'],
      en:['2–3 sets × 6–12 controlled repetitions','Rest approximately 2–3 minutes','Choose a load that allows sound technique and a few repetitions in reserve. Gradually add a repetition, then a small amount of load.']
    },
    isolation:{
      hr:['2–3 serije × 10–20 kontroliranih ponavljanja','Odmor približno 1–2 minute','Zadrži stabilan položaj zglobova; povećaj teret tek kada cijelu seriju možeš kontrolirati.'],
      en:['2–3 sets × 10–20 controlled repetitions','Rest approximately 1–2 minutes','Maintain stable joint positions; increase load once you can control the entire set.']
    },
    hold:{
      hr:['Kratki, kontrolirani izdržaji','Odmori dok možeš ponoviti položaj s dobrom kontrolom','Prvo produlji izdržaj u ugodnom položaju, zatim po potrebi povećaj opterećenje.'],
      en:['Short, controlled holds','Rest until you can repeat the position with control','Increase a comfortable hold before adding resistance if appropriate.']
    },
    mobility:{
      hr:['Polagani pokreti kroz ugodan raspon','Odmor prema potrebi','Postupno razvijaj opseg i kontrolu bez forsiranja krajnjeg položaja.'],
      en:['Slow movements through a comfortable range','Rest as needed','Develop range and control gradually without forcing the end position.']
    },
    conditioning:{
      hr:['Kratke dionice prilagođene kondiciji','Odmor do ponovne kontrole disanja i tehnike','Najprije povećaj trajanje ugodne dionice, zatim postupno tempo ili otpor.'],
      en:['Short bouts adapted to current conditioning','Rest until breathing and technique are controlled','Increase comfortable bout duration first, then gradually increase pace or resistance.']
    },
    stability:{
      hr:['Mali broj kvalitetnih ponavljanja ili kratki izdržaji','Odmor prema kvaliteti izvedbe','Napreduj od stabilnog oslonca prema zahtjevnijoj ravnoteži ili većem otporu.'],
      en:['A small number of good-quality repetitions or short holds','Rest according to movement quality','Progress from a stable support toward a more challenging balance task or greater resistance.']
    },
    pole:{
      hr:['Pojedinačni kontrolirani pokušaji','Potpuni odmor hvata i ramena između pokušaja','Prvo usavrši oslonac i kontroliran izlaz iz položaja uz nadzor instruktora.'],
      en:['Individual controlled attempts','Allow the grip and shoulders to recover between attempts','Establish secure support and a controlled exit under instructor supervision before progressing.']
    }
  };
  function profile(e){
    const c=e.categories,v=e.media.animation?.variant;
    if(v?.pattern==='pole')return 'pole';
    if(v?.timing==='hold'||c.includes('isometric'))return 'hold';
    if(c.some(key=>['mobility','flexibility','stretching'].includes(key)))return 'mobility';
    if(c.includes('strength')||c.includes('hypertrophy'))return e.type==='isolation'?'isolation':'compound';
    if(c.includes('endurance'))return 'conditioning';
    return 'stability';
  }
  function html(e){
    const group=exerciseFamily(e),v=e.media.animation?.variant;
    const family=v?.pattern==='machine'?machineFamilies[v.style]:group;
    const cue=cues[family]||['Izvedi pokret uz stabilan oslonac i kontroliran raspon.', 'Perform the movement with stable support and a controlled range.'];
    const selected=profile(e),[sets,rest,progression]=profiles[selected][language];
    const labels=t('exerciseGuidance');
    const related=data.filter(other=>other.id!==e.id&&exerciseFamily(other)===group&&
      other.muscles.primary.some(m=>e.muscles.primary.includes(m))&&other.categories.some(c=>e.categories.includes(c)));
    const alternatives=related.sort((a,b)=>Number(b.equipment.en!==e.equipment.en)-Number(a.equipment.en!==e.equipment.en)).slice(0,3);
    return `<section class="exercise-guidance">
      <h3>${labels.title}</h3>
      <p>${safe(cue[language==='en'?1:0])}</p>
      <div class="exercise-guidance-grid"><div><strong>${labels.example}</strong><p>${safe(sets)}</p></div>
      <div><strong>${labels.rest}</strong><p>${safe(rest)}</p></div></div>
      <h4>${labels.progression}</h4><p>${safe(progression)}</p>
      ${['compound','isolation'].includes(selected)?`<small>${labels.context} <a href="https://pubmed.ncbi.nlm.nih.gov/41843416/" target="_blank" rel="noopener noreferrer">ACSM (2026)</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/37414459/" target="_blank" rel="noopener noreferrer">Currier et al. (2023)</a></small>`:''}
      ${alternatives.length?`<h4>${labels.related}</h4><div class="exercise-guidance-links">${alternatives.map(other=>`<button data-related-exercise="${safe(other.id)}">${safe(other.name[language])} ${icon('arrow')}</button>`).join('')}</div>`:''}
    </section>`;
  }
  return {html};
})();
