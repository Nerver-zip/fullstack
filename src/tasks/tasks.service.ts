import { Injectable, NotFoundException } from '@nestjs/common';
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { CreateTaskDto } from './dto/create-task.dto';
import { dirname, join } from 'node:path';
import { UpdateTaskDto } from './dto/update-task.dto';

export interface Task {
  id: number;
  descricao: string;
  inicio: number;
  fim: number;
  status: string;
  resultado: number[] | null;
}

@Injectable()
export class TasksService {
  private readonly filePath = join(process.cwd(), 'data', 'tasks.json');

  private writeQueue: Promise<void> = Promise.resolve();

  private async readTasks(): Promise<Task[]> {
    try {
      const content = await readFile(this.filePath, 'utf-8');
      if (!content.trim()) {
        return [];
      }
      return JSON.parse(content) as Task[];
    } catch (error: any) {
      if (error && (error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  private async saveTasks(tasks: Task[]): Promise<void> {
    const content = JSON.stringify(tasks, null, 2);

    this.writeQueue = this.writeQueue
      .catch(() => {})
      .then(async () => {
        await mkdir(dirname(this.filePath), { recursive: true });
        await writeFile(this.filePath, content, 'utf-8');
      });

    await this.writeQueue;
  }

  async findAll(): Promise<Task[]> {
    return this.readTasks();
  }

  async findOne(id: number): Promise<Task> {
    const tasks = await this.readTasks();
    const task = tasks.find((item) => item.id === id);

    if (!task) {
      throw new NotFoundException('Tarefa não encontrada');
    }

    return task;
  }

  async create(dto: CreateTaskDto): Promise<Task> {
    const tasks = await this.readTasks();

    const task: Task = {
      id: tasks.length > 0 ? Math.max(...tasks.map((item) => item.id)) + 1 : 1,
      descricao: dto.descricao,
      inicio: dto.inicio,
      fim: dto.fim,
      status: 'PENDENTE',
      resultado: null,
    };

    tasks.push(task);
    await this.saveTasks(tasks);

    return task;
  }

  async update(id: number, dto: UpdateTaskDto): Promise<Task> {
    const tasks = await this.readTasks();
    const index = tasks.findIndex((item) => item.id === id);

    if (index === -1) {
      throw new NotFoundException('Tarefa não encontrada');
    }

    tasks[index] = {
      id,
      descricao: dto.descricao ?? tasks[index].descricao,
      inicio: dto.inicio ?? tasks[index].inicio,
      fim: dto.fim ?? tasks[index].fim,
      status: dto.status ?? tasks[index].status,
      resultado:
        dto.resultado !== undefined ? dto.resultado : tasks[index].resultado,
    };

    await this.saveTasks(tasks);

    return tasks[index];
  }

  async patch(id: number, dto: Partial<UpdateTaskDto>): Promise<Task> {
    const tasks = await this.readTasks();
    const index = tasks.findIndex((item) => item.id === id);

    if (index === -1) {
      throw new NotFoundException('Tarefa não encontrada');
    }

    tasks[index] = {
      ...tasks[index],
      ...dto,
      id,
    };

    await this.saveTasks(tasks);

    return tasks[index];
  }

  async remove(id: number): Promise<void> {
    const tasks = await this.readTasks();
    const filteredTasks = tasks.filter((item) => item.id !== id);

    if (filteredTasks.length === tasks.length) {
      throw new NotFoundException('Tarefa não encontrada');
    }

    await this.saveTasks(filteredTasks);
  }
}
