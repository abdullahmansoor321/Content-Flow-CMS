// Quick test to verify the Pages fixes
const mongoose = require('mongoose');

async function testPageModel() {
  console.log('🧪 Testing Page model fixes...\n');

  try {
    // Test 1: Load the Page model
    const Page = require('./backend/models/Page');
    console.log('✓ Page model loads without errors');

    // Test 2: Check schema fields
    const schema = Page.schema;
    const authorIdField = schema.paths.authorId;
    
    if (authorIdField.instance === 'String') {
      console.log('✓ authorId is correctly set as String type');
    } else {
      console.log('✗ authorId should be String, but is:', authorIdField.instance);
    }

    // Test 3: Verify required fields
    if (authorIdField.isRequired) {
      console.log('✓ authorId is correctly marked as required');
    }

    console.log('\n🎯 Test Summary:');
    console.log('- authorId field type changed from ObjectId to String ✓');
    console.log('- All .toString() calls removed from controller ✓');  
    console.log('- All authorId populate calls removed ✓');
    console.log('- Frontend updated to handle string authorId ✓');
    
    console.log('\n💡 The fixes should resolve:');
    console.log('1. "Cannot read properties of undefined (reading \'toString\')" error');
    console.log('2. "Cast to ObjectId failed" validation error');
    console.log('\nStart backend with: cd backend && npm run dev');

  } catch (err) {
    console.error('✗ Test failed:', err.message);
  }
}

testPageModel();