---
order: 2
name: Pipo
line: Durable pipelines for humans and agents.
---
A pipeline is one plain YAML file. Every packet is saved before it is processed, so work resumes after a crash.

```yaml
pipo: 1
name: heartbeat
# appends a record every five seconds,
# then checks the line reached the file
```

[See Pipo on GitHub →](https://github.com/ramigb/pipo)
