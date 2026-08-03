import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ChatInput from '../src/components/ChatInput.vue'

describe('ChatInput', () => {
  it('渲染 textarea 和发送按钮', () => {
    const wrapper = mount(ChatInput)
    expect(wrapper.find('textarea').exists()).toBe(true)
    expect(wrapper.find('.send-btn').exists()).toBe(true)
  })

  it('空文本时按钮禁用', () => {
    const wrapper = mount(ChatInput)
    expect(wrapper.find('.send-btn').attributes('disabled')).toBeDefined()
  })

  it('输入文本后按钮可用', async () => {
    const wrapper = mount(ChatInput)
    await wrapper.find('textarea').setValue('你好')
    expect(wrapper.find('.send-btn').attributes('disabled')).toBeUndefined()
  })

  it('点击发送按钮触发 send 事件', async () => {
    const wrapper = mount(ChatInput)
    await wrapper.find('textarea').setValue('测试消息')
    await wrapper.find('.send-btn').trigger('click')
    expect(wrapper.emitted('send')).toBeTruthy()
    expect(wrapper.emitted('send')[0][0]).toBe('测试消息')
  })

  it('loading 状态时按钮禁用', async () => {
    const wrapper = mount(ChatInput, {
      props: { loading: true }
    })
    await wrapper.find('textarea').setValue('测试消息')
    expect(wrapper.find('.send-btn').attributes('disabled')).toBeDefined()
  })

  it('空字符串不触发发送', async () => {
    const wrapper = mount(ChatInput)
    await wrapper.find('textarea').setValue('   ')
    await wrapper.find('.send-btn').trigger('click')
    expect(wrapper.emitted('send')).toBeFalsy()
  })
})
