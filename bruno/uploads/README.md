# Upload API Tests

Generate boundary-size fixtures before running tests:

```sh
node bruno/uploads/fixtures/generate-fixtures.cjs
```

Select the local environment and log in first.
Run the success folder in sequence, then the rejected folder.
Verify rejected requests do not create uploaded files.
