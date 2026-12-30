import test from 'node:test'
import assert from 'node:assert/strict'
import {prompts,propose} from './prompts.js'
test('role prompts never enter a draft without selection',()=>{
 const [,item]=prompts('Cashier','duties')[0]
 assert.match(item,/merchandise/)
 assert.equal(propose('',[],'duties'),'')
 assert.equal(propose(item,[item],'duties'),item)
})
test('leaving uses one explicit choice',()=>{
 assert.equal(propose('old',['Temporary assignment ended.'],'reason'),'Temporary assignment ended.')
})
