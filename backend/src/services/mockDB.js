const { v4: uuidv4 } = require('uuid');

class MockQuery {
    constructor(data) {
        this.data = data;
    }

    sort(sortOpts) {
        const key = Object.keys(sortOpts)[0];
        const dir = sortOpts[key];

        this.data.sort((a, b) => {
            if (a[key] < b[key]) return dir === 1 ? -1 : 1;
            if (a[key] > b[key]) return dir === 1 ? 1 : -1;
            return 0;
        });

        return this;
    }

    then(resolve, reject) {
        return Promise.resolve(this.data).then(resolve, reject);
    }

    // Also support catch/finally if strictly mimicking Promise
    catch(reject) {
        return Promise.resolve(this.data).catch(reject);
    }
}

class MockCollection {
    constructor(name) {
        this.name = name;
        this.data = [];
    }

    // Remove async to return MockQuery synchronously
    find(query = {}) {
        let results = this.data.filter(item => {
            return Object.keys(query).every(key => item[key] === query[key]);
        });

        return new MockQuery(results);
    }

    async findById(id) {
        return this.data.find(item => item._id === id) || null;
    }

    async create(doc) {
        const newDoc = {
            _id: uuidv4(),
            ...doc,
            createdAt: new Date(),
            updatedAt: new Date(),
            toObject: function () { return this; }
        };
        this.data.push(newDoc);
        return newDoc;
    }

    async findByIdAndUpdate(id, update, options) {
        const idx = this.data.findIndex(item => item._id === id);
        if (idx === -1) return null;

        this.data[idx] = {
            ...this.data[idx],
            ...update,
            updatedAt: new Date(),
            toObject: function () { return this; }
        };

        return this.data[idx];
    }
}

const db = {
    Invoice: new MockCollection('Invoice'),
    InvoiceLine: new MockCollection('InvoiceLine'),
    Payment: new MockCollection('Payment')
};

module.exports = db;
