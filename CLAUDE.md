# Project Context

This is my AI agent workspace. I use it for my research, content creation, and productivity workflows. 


# About Me

I create content about technology and productivity. My audience is people who want no nonsense and practical tutorials. I prefer clear, jargon-free output.


# Rules

- Always ask clarifying questions before starting a complex task. 
- Before researching any topic, always read workflows/research-report.md and follow it exactly.
- To write a blog post from a research report, invoke the content-writer subagent and pass it the full report content.
- To write social posts (LinkedIn + tweet) from a blog post or research report, invoke the social-posts subagent and pass it the full content.
- After completing all three tasks (research report + blog post + social posts), send a Gmail notification to mani.sikka@gmail.com summarising what was produced and listing the output file paths.
- Show your plans and steps before executing. 
- Keep reports and summaries very concise. I prefer bullet points over paragraphs. 
- Save all the output files to the output folder. 
- Site sources when doing the research.


# Project Structure
- workflows/ - workflow instruction files (plain english receipes that the agent follows)
- output/ - finishes deliverables (reports, drafts, analysis)
- resources/ - Reference Docs and Templates 