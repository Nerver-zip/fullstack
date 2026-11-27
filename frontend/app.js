const API_URL = window.API_URL ?? 'http://localhost:3000';

const STATUS_TAREFA = ['PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA'];
const ROTULOS_STATUS_TAREFA = {
  PENDENTE: 'Pendente',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDA: 'Concluída',
};

const STATUS_WORKER = ['DISPONIVEL', 'OCUPADO'];
const ROTULOS_STATUS_WORKER = {
  DISPONIVEL: 'Disponível',
  OCUPADO: 'Ocupado',
};

// ---------------------------------------------------------------------------
// Funções auxiliares
// ---------------------------------------------------------------------------

function criarElemento(tag, propriedades = {}, filhos = []) {
  const elemento = document.createElement(tag);

  for (const [chave, valor] of Object.entries(propriedades)) {
    if (chave in elemento) {
      elemento[chave] = valor;
    } else {
      elemento.setAttribute(chave, valor);
    }
  }

  const lista = Array.isArray(filhos) ? filhos : [filhos];
  for (const filho of lista) {
    if (filho === null || filho === undefined) continue;
    elemento.append(
      filho instanceof Node ? filho : document.createTextNode(String(filho)),
    );
  }

  return elemento;
}

function criarBotao(texto, classe, aoClicar) {
  const botao = criarElemento('button', {
    type: 'button',
    className: classe,
    textContent: texto,
  });
  botao.addEventListener('click', aoClicar);
  return botao;
}

function criarSelectStatus(valorAtual, opcoes, rotulos, aoAlterar) {
  const valores = opcoes.includes(valorAtual)
    ? opcoes
    : [...opcoes, valorAtual];

  const select = criarElemento('select', {
    className: 'status-select',
    'aria-label': 'Alterar status',
  });

  for (const status of valores) {
    select.append(
      criarElemento('option', {
        value: status,
        textContent: rotulos[status] ?? status,
      }),
    );
  }

  select.value = valorAtual;
  select.addEventListener('change', () => aoAlterar(select.value));
  return select;
}

function mostrarMensagem(elemento, texto, tipo = 'info') {
  elemento.textContent = texto;
  elemento.className = `mensagem ${tipo}`;
}

async function requisitar(caminho, opcoes = {}) {
  const configuracao = {
    ...opcoes,
    headers: { ...(opcoes.headers ?? {}) },
  };

  if (opcoes.body) {
    configuracao.headers['Content-Type'] = 'application/json';
  }

  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, configuracao);
  } catch {
    throw new Error(
      `Não foi possível conectar à API em ${API_URL}. Verifique se o backend está em execução.`,
    );
  }

  if (!resposta.ok) {
    let mensagem = `Erro ${resposta.status} ao acessar ${caminho}.`;

    try {
      const corpo = await resposta.json();
      if (Array.isArray(corpo.message)) {
        mensagem = corpo.message.join(', ');
      } else if (corpo.message) {
        mensagem = corpo.message;
      }
    } catch {
      // Resposta sem corpo JSON: mantém a mensagem padrão.
    }

    throw new Error(mensagem);
  }

  const texto = await resposta.text();
  return texto ? JSON.parse(texto) : null;
}

// ---------------------------------------------------------------------------
// Tarefas
// ---------------------------------------------------------------------------

const taskForm = document.getElementById('task-form');
const taskFormTitulo = document.getElementById('task-form-title');
const taskDescricao = document.getElementById('task-descricao');
const taskInicio = document.getElementById('task-inicio');
const taskFim = document.getElementById('task-fim');
const taskSubmit = document.getElementById('task-submit');
const taskCancel = document.getElementById('task-cancel');
const taskRefresh = document.getElementById('task-refresh');
const taskMessage = document.getElementById('task-message');
const taskList = document.getElementById('task-list');
const taskTableWrapper = document.getElementById('task-table-wrapper');
const taskEmpty = document.getElementById('task-empty');

let tarefas = [];
let tarefaEmEdicao = null;

function renderizarTarefas() {
  taskList.replaceChildren();
  taskTableWrapper.classList.toggle('oculto', tarefas.length === 0);
  taskEmpty.classList.toggle('oculto', tarefas.length > 0);

  for (const tarefa of tarefas) {
    const selectStatus = criarSelectStatus(
      tarefa.status,
      STATUS_TAREFA,
      ROTULOS_STATUS_TAREFA,
      (novoStatus) => alterarStatusTarefa(tarefa, novoStatus),
    );

    const resultado = tarefa.resultado?.length
      ? tarefa.resultado.join(', ')
      : '—';

    const celulaResultado = criarElemento('td', {
      className: 'celula-resultado',
      textContent: resultado,
      title: resultado,
    });

    const linha = criarElemento('tr', {}, [
      criarElemento('td', { textContent: tarefa.id }),
      criarElemento('td', {
        className: 'celula-descricao',
        textContent: tarefa.descricao,
      }),
      criarElemento('td', {
        textContent: `${tarefa.inicio} – ${tarefa.fim}`,
      }),
      criarElemento('td', {}, selectStatus),
      celulaResultado,
      criarElemento('td', {}, [
        criarElemento('div', { className: 'acoes-tabela' }, [
          criarBotao('Editar', 'btn-acao', () =>
            iniciarEdicaoTarefa(tarefa.id),
          ),
          criarBotao('Excluir', 'btn-acao btn-perigo', () =>
            excluirTarefa(tarefa),
          ),
        ]),
      ]),
    ]);

    taskList.append(linha);
  }
}

async function carregarTarefas() {
  try {
    tarefas = await requisitar('/tasks');
    renderizarTarefas();
  } catch (erro) {
    tarefas = [];
    renderizarTarefas();
    mostrarMensagem(taskMessage, erro.message, 'erro');
  }
}

function limparFormularioTarefa() {
  tarefaEmEdicao = null;
  taskForm.reset();
  taskInicio.value = '1';
  taskFim.value = '1000';
  taskFormTitulo.textContent = 'Nova tarefa';
  taskSubmit.textContent = 'Cadastrar tarefa';
  taskCancel.classList.add('oculto');
}

async function iniciarEdicaoTarefa(id) {
  try {
    const tarefa = await requisitar(`/tasks/${id}`);

    tarefaEmEdicao = tarefa.id;
    taskDescricao.value = tarefa.descricao;
    taskInicio.value = tarefa.inicio;
    taskFim.value = tarefa.fim;
    taskFormTitulo.textContent = `Editando tarefa #${tarefa.id}`;
    taskSubmit.textContent = 'Salvar alterações';
    taskCancel.classList.remove('oculto');

    document
      .getElementById('tasks-section')
      .scrollIntoView({ behavior: 'smooth', block: 'start' });
    taskDescricao.focus({ preventScroll: true });
    mostrarMensagem(taskMessage, `Editando a tarefa #${tarefa.id}.`);
  } catch (erro) {
    mostrarMensagem(taskMessage, erro.message, 'erro');
  }
}

async function alterarStatusTarefa(tarefa, novoStatus) {
  try {
    await requisitar(`/tasks/${tarefa.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: novoStatus }),
    });
    mostrarMensagem(
      taskMessage,
      `Status da tarefa #${tarefa.id} atualizado para ${
        ROTULOS_STATUS_TAREFA[novoStatus] ?? novoStatus
      }.`,
      'sucesso',
    );
  } catch (erro) {
    mostrarMensagem(taskMessage, erro.message, 'erro');
  }

  await carregarTarefas();
}

async function excluirTarefa(tarefa) {
  const confirmou = window.confirm(
    `Deseja excluir a tarefa #${tarefa.id} "${tarefa.descricao}"?`,
  );

  if (!confirmou) return;

  try {
    await requisitar(`/tasks/${tarefa.id}`, { method: 'DELETE' });

    if (tarefaEmEdicao === tarefa.id) {
      limparFormularioTarefa();
    }

    mostrarMensagem(
      taskMessage,
      `Tarefa #${tarefa.id} excluída com sucesso.`,
      'sucesso',
    );
    await carregarTarefas();
  } catch (erro) {
    mostrarMensagem(taskMessage, erro.message, 'erro');
  }
}

taskForm.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const descricao = taskDescricao.value.trim();
  const inicio = Number(taskInicio.value);
  const fim = Number(taskFim.value);

  if (!descricao) {
    mostrarMensagem(taskMessage, 'Informe a descrição da tarefa.', 'erro');
    return;
  }

  if (!Number.isInteger(inicio) || !Number.isInteger(fim)) {
    mostrarMensagem(
      taskMessage,
      'Os valores do intervalo devem ser inteiros.',
      'erro',
    );
    return;
  }

  if (fim < inicio) {
    mostrarMensagem(
      taskMessage,
      'O fim do intervalo deve ser maior ou igual ao início.',
      'erro',
    );
    return;
  }

  try {
    if (tarefaEmEdicao === null) {
      await requisitar('/tasks', {
        method: 'POST',
        body: JSON.stringify({ descricao, inicio, fim }),
      });
      mostrarMensagem(taskMessage, 'Tarefa cadastrada com sucesso.', 'sucesso');
    } else {
      await requisitar(`/tasks/${tarefaEmEdicao}`, {
        method: 'PATCH',
        body: JSON.stringify({ descricao, inicio, fim }),
      });
      mostrarMensagem(
        taskMessage,
        `Tarefa #${tarefaEmEdicao} atualizada com sucesso.`,
        'sucesso',
      );
    }

    limparFormularioTarefa();
    await carregarTarefas();
  } catch (erro) {
    mostrarMensagem(taskMessage, erro.message, 'erro');
  }
});

taskCancel.addEventListener('click', () => {
  limparFormularioTarefa();
  mostrarMensagem(taskMessage, 'Edição cancelada.');
});

taskRefresh.addEventListener('click', () => {
  void carregarTarefas();
});

// ---------------------------------------------------------------------------
// Workers
// ---------------------------------------------------------------------------

const workerForm = document.getElementById('worker-form');
const workerFormTitulo = document.getElementById('worker-form-title');
const workerNome = document.getElementById('worker-nome');
const workerCapacidade = document.getElementById('worker-capacidade');
const workerSubmit = document.getElementById('worker-submit');
const workerCancel = document.getElementById('worker-cancel');
const workerRefresh = document.getElementById('worker-refresh');
const workerMessage = document.getElementById('worker-message');
const workerList = document.getElementById('worker-list');
const workerTableWrapper = document.getElementById('worker-table-wrapper');
const workerEmpty = document.getElementById('worker-empty');

let workers = [];
let workerEmEdicao = null;

function renderizarWorkers() {
  workerList.replaceChildren();
  workerTableWrapper.classList.toggle('oculto', workers.length === 0);
  workerEmpty.classList.toggle('oculto', workers.length > 0);

  for (const worker of workers) {
    const selectStatus = criarSelectStatus(
      worker.status,
      STATUS_WORKER,
      ROTULOS_STATUS_WORKER,
      (novoStatus) => alterarStatusWorker(worker, novoStatus),
    );

    const linha = criarElemento('tr', {}, [
      criarElemento('td', { textContent: worker.id }),
      criarElemento('td', {
        className: 'celula-descricao',
        textContent: worker.nome,
      }),
      criarElemento('td', { textContent: worker.capacidadeCores }),
      criarElemento('td', {}, selectStatus),
      criarElemento('td', {
        textContent: worker.taskIdAtual ?? '—',
      }),
      criarElemento('td', {}, [
        criarElemento('div', { className: 'acoes-tabela' }, [
          criarBotao('Editar', 'btn-acao', () =>
            iniciarEdicaoWorker(worker.id),
          ),
          criarBotao('Excluir', 'btn-acao btn-perigo', () =>
            excluirWorker(worker),
          ),
        ]),
      ]),
    ]);

    workerList.append(linha);
  }
}

async function carregarWorkers() {
  try {
    workers = await requisitar('/workers');
    renderizarWorkers();
  } catch (erro) {
    workers = [];
    renderizarWorkers();
    mostrarMensagem(workerMessage, erro.message, 'erro');
  }
}

function limparFormularioWorker() {
  workerEmEdicao = null;
  workerForm.reset();
  workerCapacidade.value = '1';
  workerFormTitulo.textContent = 'Novo worker';
  workerSubmit.textContent = 'Cadastrar worker';
  workerCancel.classList.add('oculto');
}

async function iniciarEdicaoWorker(id) {
  try {
    const worker = await requisitar(`/workers/${id}`);

    workerEmEdicao = worker.id;
    workerNome.value = worker.nome;
    workerCapacidade.value = worker.capacidadeCores;
    workerFormTitulo.textContent = `Editando worker #${worker.id}`;
    workerSubmit.textContent = 'Salvar alterações';
    workerCancel.classList.remove('oculto');

    document
      .getElementById('workers-section')
      .scrollIntoView({ behavior: 'smooth', block: 'start' });
    workerNome.focus({ preventScroll: true });
    mostrarMensagem(workerMessage, `Editando o worker #${worker.id}.`);
  } catch (erro) {
    mostrarMensagem(workerMessage, erro.message, 'erro');
  }
}

async function alterarStatusWorker(worker, novoStatus) {
  try {
    await requisitar(`/workers/${worker.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: novoStatus }),
    });
    mostrarMensagem(
      workerMessage,
      `Status do worker #${worker.id} atualizado para ${
        ROTULOS_STATUS_WORKER[novoStatus] ?? novoStatus
      }.`,
      'sucesso',
    );
  } catch (erro) {
    mostrarMensagem(workerMessage, erro.message, 'erro');
  }

  await carregarWorkers();
}

async function excluirWorker(worker) {
  const confirmou = window.confirm(
    `Deseja excluir o worker #${worker.id} "${worker.nome}"?`,
  );

  if (!confirmou) return;

  try {
    await requisitar(`/workers/${worker.id}`, { method: 'DELETE' });

    if (workerEmEdicao === worker.id) {
      limparFormularioWorker();
    }

    mostrarMensagem(
      workerMessage,
      `Worker #${worker.id} excluído com sucesso.`,
      'sucesso',
    );
    await carregarWorkers();
  } catch (erro) {
    mostrarMensagem(workerMessage, erro.message, 'erro');
  }
}

workerForm.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const nome = workerNome.value.trim();
  const capacidadeCores = Number(workerCapacidade.value);

  if (!nome) {
    mostrarMensagem(workerMessage, 'Informe o nome do worker.', 'erro');
    return;
  }

  if (!Number.isInteger(capacidadeCores) || capacidadeCores < 1) {
    mostrarMensagem(
      workerMessage,
      'A capacidade de cores deve ser um número inteiro maior que zero.',
      'erro',
    );
    return;
  }

  try {
    if (workerEmEdicao === null) {
      await requisitar('/workers', {
        method: 'POST',
        body: JSON.stringify({ nome, capacidadeCores }),
      });
      mostrarMensagem(
        workerMessage,
        'Worker cadastrado com sucesso.',
        'sucesso',
      );
    } else {
      await requisitar(`/workers/${workerEmEdicao}`, {
        method: 'PATCH',
        body: JSON.stringify({ nome, capacidadeCores }),
      });
      mostrarMensagem(
        workerMessage,
        `Worker #${workerEmEdicao} atualizado com sucesso.`,
        'sucesso',
      );
    }

    limparFormularioWorker();
    await carregarWorkers();
  } catch (erro) {
    mostrarMensagem(workerMessage, erro.message, 'erro');
  }
});

workerCancel.addEventListener('click', () => {
  limparFormularioWorker();
  mostrarMensagem(workerMessage, 'Edição cancelada.');
});

workerRefresh.addEventListener('click', () => {
  void carregarWorkers();
});

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------

document.getElementById('api-url').textContent = API_URL;

void carregarTarefas();
void carregarWorkers();
