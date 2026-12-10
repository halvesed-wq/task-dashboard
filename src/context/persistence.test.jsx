import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, act } from '@testing-library/react';
import { TaskProvider, useTaskContext } from './TaskContext';
import { TagProvider, useTagContext } from './TagContext';
import { ListProvider, useListContext } from './ListContext';
import { STORAGE_KEYS } from '../common/utils/storage';

const read = (key) => JSON.parse(window.localStorage.getItem(key));

// Renders all providers and exposes the context values through `ref`
const renderProviders = () => {
  const ref = {};
  const Probe = () => {
    ref.task = useTaskContext();
    ref.tag = useTagContext();
    ref.list = useListContext();
    return null;
  };
  const utils = render(
    <TaskProvider>
      <TagProvider>
        <ListProvider>
          <Probe />
        </ListProvider>
      </TagProvider>
    </TaskProvider>
  );
  return { ref, ...utils };
};

describe('localStorage persistence', () => {
  it('starts with defaults when nothing is stored', () => {
    const { ref } = renderProviders();
    expect(ref.task.tasks).toEqual([]);
    expect(ref.tag.tags).toEqual([]);
    expect(ref.list.taskLists).toEqual([{ id: 'default', title: 'All Tasks', filters: [] }]);
  });

  it('saves tasks, tags and lists when they change', () => {
    const { ref } = renderProviders();
    let task;
    let list;
    act(() => {
      task = ref.task.addTask({ title: 'Write tests', isCompleted: false, tags: ['work'] });
    });
    act(() => {
      ref.tag.addTag('home');
    });
    act(() => {
      list = ref.list.addTaskList();
    });

    expect(read(STORAGE_KEYS.tasks)).toEqual([task]);
    expect(read(STORAGE_KEYS.tags)).toEqual(expect.arrayContaining(['work', 'home']));
    expect(read(STORAGE_KEYS.taskLists).map((l) => l.id)).toEqual(['default', list.id]);
  });

  it('restores saved data after a reload (remount)', () => {
    const first = renderProviders();
    act(() => {
      first.ref.task.addTask({ title: 'Persist me', isCompleted: false, tags: ['urgent'] });
    });
    act(() => {
      first.ref.list.updateTaskList('default', { title: 'Everything' });
    });
    const savedTask = first.ref.task.tasks[0];
    first.unmount();

    const second = renderProviders();
    expect(second.ref.task.tasks).toEqual([savedTask]);
    expect(second.ref.task.stats).toEqual({ total: 1, completed: 0, remaining: 1 });
    expect(second.ref.tag.tags).toContain('urgent');
    expect(second.ref.list.taskLists[0].title).toBe('Everything');
  });

  it('persists toggles and deletions', () => {
    const { ref } = renderProviders();
    let a;
    let b;
    act(() => {
      a = ref.task.addTask({ title: 'A', isCompleted: false, tags: [] });
    });
    act(() => {
      b = ref.task.addTask({ title: 'B', isCompleted: false, tags: [] });
    });
    act(() => {
      ref.task.toggleTask(a.id);
    });
    act(() => {
      ref.task.deleteTask(b.id);
    });
    expect(read(STORAGE_KEYS.tasks)).toEqual([{ ...a, isCompleted: true }]);
  });

  it('falls back to defaults when stored data is corrupted or invalid', () => {
    window.localStorage.setItem(STORAGE_KEYS.tasks, '{broken');
    window.localStorage.setItem(STORAGE_KEYS.tags, JSON.stringify([1, 2]));
    window.localStorage.setItem(STORAGE_KEYS.taskLists, JSON.stringify({ nope: true }));

    const { ref } = renderProviders();
    expect(ref.task.tasks).toEqual([]);
    expect(ref.tag.tags).toEqual([]);
    expect(ref.list.taskLists).toEqual([{ id: 'default', title: 'All Tasks', filters: [] }]);
  });

  it('re-adds the default list if it is missing from storage', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.taskLists,
      JSON.stringify([{ id: 'list-1', title: 'Work', filters: [] }])
    );
    const { ref } = renderProviders();
    expect(ref.list.taskLists.map((l) => l.id)).toEqual(['default', 'list-1']);
  });
});
