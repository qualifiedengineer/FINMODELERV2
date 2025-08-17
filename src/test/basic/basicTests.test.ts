import { describe, it, expect } from 'vitest'

describe('Basic Tests', () => {
  it('should run basic math operations', () => {
    expect(2 + 2).toBe(4)
    expect(10 - 5).toBe(5)
    expect(3 * 4).toBe(12)
    expect(8 / 2).toBe(4)
  })

  it('should handle string operations', () => {
    expect('hello'.toUpperCase()).toBe('HELLO')
    expect('WORLD'.toLowerCase()).toBe('world')
    expect('test'.length).toBe(4)
  })

  it('should handle array operations', () => {
    const arr = [1, 2, 3, 4, 5]
    expect(arr.length).toBe(5)
    expect(arr.includes(3)).toBe(true)
    expect(arr.filter(x => x > 3)).toEqual([4, 5])
  })

  it('should handle object operations', () => {
    const obj = { name: 'test', value: 42 }
    expect(obj.name).toBe('test')
    expect(obj.value).toBe(42)
    expect(Object.keys(obj)).toEqual(['name', 'value'])
  })

  it('should handle async operations', async () => {
    const promise = Promise.resolve('async result')
    const result = await promise
    expect(result).toBe('async result')
  })

  it('should handle error cases', () => {
    expect(() => {
      throw new Error('test error')
    }).toThrow('test error')
  })

  it('should handle date operations', () => {
    const date = new Date(2024, 0, 1) // Year, Month (0-based), Day
    expect(date.getFullYear()).toBe(2024)
    expect(date.getMonth()).toBe(0) // January is 0
    expect(date.getDate()).toBe(1)
  })

  it('should handle JSON operations', () => {
    const obj = { test: 'value', number: 123 }
    const json = JSON.stringify(obj)
    const parsed = JSON.parse(json)
    
    expect(parsed).toEqual(obj)
    expect(parsed.test).toBe('value')
    expect(parsed.number).toBe(123)
  })

  it('should handle regular expressions', () => {
    const text = 'The quick brown fox'
    const regex = /quick/i
    
    expect(regex.test(text)).toBe(true)
    expect(text.match(regex)).toBeTruthy()
    expect(text.replace(regex, 'slow')).toBe('The slow brown fox')
  })

  it('should handle type checking', () => {
    expect(typeof 'string').toBe('string')
    expect(typeof 123).toBe('number')
    expect(typeof true).toBe('boolean')
    expect(typeof {}).toBe('object')
    expect(typeof []).toBe('object')
    expect(Array.isArray([])).toBe(true)
    expect(Array.isArray({})).toBe(false)
  })
})