const product = $('#product');
const general = product.options[0];
const requestedId = new URLSearchParams(location.search).get('product');
let selectedByUser=false;

function renderSupport() {
  const selected = selectedByUser ? product.value : requestedId;
  product.replaceChildren(general, ...projects.map(p => new Option(t(p.title), p.id)));
  if (projects.some(p => p.id === selected)) product.value = selected;
  prepareEmail();
}

function prepareEmail() {
  const project = product.selectedOptions[0].text;
  const address = product.value === 'fsim-replay' ? 'support@fsimreplay.com' : 'support@cpteale.com';
  const subject = '[CPTEALE] ' + project;
  const body = t([
    'Bonjour,\n\nProjet : ' + project + '\nVersion du produit : \nSimulateur et version : \nAppareil et système : \n\nProblème rencontré : \nÉtapes pour le reproduire : \nMessage d’erreur : \n',
    'Hello,\n\nProject: ' + project + '\nProduct version: \nSimulator and version: \nDevice and operating system: \n\nProblem: \nSteps to reproduce: \nError message: \n'
  ]);
  $('#email').textContent = address;
  $('#email').href = 'mailto:' + address;
  $('#mailto').href = 'mailto:' + address + '?subject=' + encodeURIComponent(subject) +
    '&body=' + encodeURIComponent(body.replaceAll('\n', '\r\n'));
}

product.addEventListener('change', () => {selectedByUser=true;prepareEmail();});
document.addEventListener('localechange', renderSupport);
document.addEventListener('catalogready', renderSupport);
renderSupport();
